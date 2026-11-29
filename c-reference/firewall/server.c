/*
 * Firewall Configuration Manager — reference server (rebuild).
 *
 *   ./server <port>    concurrent TCP server, one detached pthread per client
 *   ./server -i        interactive mode: read requests from stdin
 *
 * Protocol: one request line per connection, one response.
 *   A <rule>       -> Rule added | Invalid rule
 *   C <ip> <port>  -> Connection accepted | Connection rejected |
 *                     Illegal IP address or port specified
 *   D <rule>       -> Rule deleted | Rule not found | Rule invalid
 *   L              -> "Rule: ..." lines, each followed by its "Query: ..." lines
 *   R              -> every request received, in order
 *   otherwise      -> Illegal request
 *
 * All shared state (rule list + request log) is guarded by one mutex.
 * This is the reference for the in-browser TypeScript port; it is not deployed.
 */
#define _POSIX_C_SOURCE 200809L

#include <arpa/inet.h>
#include <ctype.h>
#include <errno.h>
#include <netinet/in.h>
#include <pthread.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <unistd.h>

#define MAX_LINE 1024

typedef struct { uint32_t start, end; } range_t;

typedef struct query {
    uint32_t ip;
    uint16_t port;
    struct query *next;
} query_t;

typedef struct rule {
    range_t ips, ports;
    query_t *queries, *queries_tail;
    struct rule *next;
} rule_t;

typedef struct request {
    char *text;
    struct request *next;
} request_t;

static rule_t *rules, *rules_tail;
static request_t *requests, *requests_tail;
static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;

/* ── Growable output buffer ─────────────────────────────────────── */

typedef struct { char *buf; size_t len, cap; } sbuf_t;

static int sb_append(sbuf_t *sb, const char *s) {
    size_t n = strlen(s);
    if (sb->len + n + 1 > sb->cap) {
        size_t cap = sb->cap ? sb->cap : 128;
        while (cap < sb->len + n + 1) cap *= 2;
        char *p = realloc(sb->buf, cap);
        if (!p) return -1;
        sb->buf = p;
        sb->cap = cap;
    }
    memcpy(sb->buf + sb->len, s, n + 1);
    sb->len += n;
    return 0;
}

/* ── Parsing ────────────────────────────────────────────────────── */

/* Parse "[0-9]+" (no sign, no leading zeros) in [0, max] from s[0..n). */
static int parse_uint(const char *s, size_t n, unsigned long max, unsigned long *out) {
    if (n == 0 || n > 5 || (n > 1 && s[0] == '0')) return -1;
    unsigned long v = 0;
    for (size_t i = 0; i < n; i++) {
        if (!isdigit((unsigned char)s[i])) return -1;
        v = v * 10 + (unsigned long)(s[i] - '0');
    }
    if (v > max) return -1;
    *out = v;
    return 0;
}

static int parse_ip(const char *s, size_t n, uint32_t *out) {
    uint32_t v = 0;
    int parts = 0;
    size_t i = 0;
    while (parts < 4) {
        size_t j = i;
        while (j < n && s[j] != '.') j++;
        unsigned long oct;
        if (j - i > 3 || parse_uint(s + i, j - i, 255, &oct) < 0) return -1;
        v = (v << 8) | (uint32_t)oct;
        parts++;
        if (j == n) break;
        i = j + 1;
    }
    if (parts != 4 || i > n) return -1;
    /* Reject trailing characters such as "1.2.3.4.5". */
    {
        size_t dots = 0;
        for (size_t k = 0; k < n; k++) dots += s[k] == '.';
        if (dots != 3) return -1;
    }
    *out = v;
    return 0;
}

static int parse_port(const char *s, size_t n, uint32_t *out) {
    unsigned long v;
    if (parse_uint(s, n, 65535, &v) < 0) return -1;
    *out = (uint32_t)v;
    return 0;
}

typedef int (*parse_one_fn)(const char *, size_t, uint32_t *);

static int parse_range(const char *s, size_t n, parse_one_fn one, range_t *r) {
    const char *dash = memchr(s, '-', n);
    if (!dash) {
        if (one(s, n, &r->start) < 0) return -1;
        r->end = r->start;
        return 0;
    }
    size_t a = (size_t)(dash - s);
    if (one(s, a, &r->start) < 0 || one(dash + 1, n - a - 1, &r->end) < 0) return -1;
    return r->start < r->end ? 0 : -1;
}

/* Split s into exactly two whitespace-separated tokens. */
static int two_tokens(const char *s, const char **t1, size_t *n1, const char **t2, size_t *n2) {
    while (*s == ' ' || *s == '\t') s++;
    *t1 = s;
    while (*s && *s != ' ' && *s != '\t') s++;
    *n1 = (size_t)(s - *t1);
    while (*s == ' ' || *s == '\t') s++;
    *t2 = s;
    while (*s && *s != ' ' && *s != '\t') s++;
    *n2 = (size_t)(s - *t2);
    while (*s == ' ' || *s == '\t') s++;
    return (*n1 && *n2 && *s == '\0') ? 0 : -1;
}

static int parse_rule(const char *s, range_t *ips, range_t *ports) {
    const char *a, *b;
    size_t na, nb;
    if (two_tokens(s, &a, &na, &b, &nb) < 0) return -1;
    if (parse_range(a, na, parse_ip, ips) < 0) return -1;
    return parse_range(b, nb, parse_port, ports);
}

static int parse_query(const char *s, uint32_t *ip, uint32_t *port) {
    const char *a, *b;
    size_t na, nb;
    if (two_tokens(s, &a, &na, &b, &nb) < 0) return -1;
    if (parse_ip(a, na, ip) < 0) return -1;
    return parse_port(b, nb, port);
}

/* ── Formatting ─────────────────────────────────────────────────── */

static void fmt_ip(char *out, size_t n, uint32_t ip) {
    snprintf(out, n, "%u.%u.%u.%u", ip >> 24, (ip >> 16) & 255, (ip >> 8) & 255, ip & 255);
}

static void fmt_rule(char *out, size_t n, const rule_t *r) {
    char a[16], b[16];
    fmt_ip(a, sizeof a, r->ips.start);
    fmt_ip(b, sizeof b, r->ips.end);
    int k = r->ips.start == r->ips.end ? snprintf(out, n, "%s ", a)
                                       : snprintf(out, n, "%s-%s ", a, b);
    if (r->ports.start == r->ports.end)
        snprintf(out + k, n - (size_t)k, "%u", r->ports.start);
    else
        snprintf(out + k, n - (size_t)k, "%u-%u", r->ports.start, r->ports.end);
}

/* ── Request handling (caller holds `lock`) ─────────────────────── */

static char *trim(char *s) {
    while (isspace((unsigned char)*s)) s++;
    char *e = s + strlen(s);
    while (e > s && isspace((unsigned char)e[-1])) *--e = '\0';
    return s;
}

static int log_request(const char *line) {
    request_t *r = malloc(sizeof *r);
    if (!r) return -1;
    r->text = strdup(line);
    if (!r->text) { free(r); return -1; }
    r->next = NULL;
    if (requests_tail) requests_tail->next = r; else requests = r;
    requests_tail = r;
    return 0;
}

static void free_queries(query_t *q) {
    while (q) { query_t *n = q->next; free(q); q = n; }
}

/* Returns a malloc'd response string (caller frees), or NULL on OOM. */
static char *process(char *raw) {
    char *line = trim(raw);
    sbuf_t out = {0};
    if (log_request(line) < 0) return NULL;

    char cmd = line[0];
    const char *arg = line + 1;
    int bare = line[0] && line[1] == '\0';
    int has_arg = bare || (line[0] && (line[1] == ' ' || line[1] == '\t'));

    if (cmd == 'A' && has_arg) {
        rule_t *r = calloc(1, sizeof *r);
        if (!r) return NULL;
        if (parse_rule(arg, &r->ips, &r->ports) < 0) {
            free(r);
            sb_append(&out, "Invalid rule");
        } else {
            if (rules_tail) rules_tail->next = r; else rules = r;
            rules_tail = r;
            sb_append(&out, "Rule added");
        }
    } else if (cmd == 'C' && has_arg) {
        uint32_t ip, port;
        if (parse_query(arg, &ip, &port) < 0) {
            sb_append(&out, "Illegal IP address or port specified");
        } else {
            rule_t *r = rules;
            while (r && !(ip >= r->ips.start && ip <= r->ips.end &&
                          port >= r->ports.start && port <= r->ports.end))
                r = r->next;
            if (!r) {
                sb_append(&out, "Connection rejected");
            } else {
                query_t *q = calloc(1, sizeof *q);
                if (!q) return NULL;
                q->ip = ip;
                q->port = (uint16_t)port;
                if (r->queries_tail) r->queries_tail->next = q; else r->queries = q;
                r->queries_tail = q;
                sb_append(&out, "Connection accepted");
            }
        }
    } else if (cmd == 'D' && has_arg) {
        range_t ips, ports;
        if (parse_rule(arg, &ips, &ports) < 0) {
            sb_append(&out, "Rule invalid");
        } else {
            rule_t *prev = NULL, *r = rules;
            while (r && !(r->ips.start == ips.start && r->ips.end == ips.end &&
                          r->ports.start == ports.start && r->ports.end == ports.end)) {
                prev = r;
                r = r->next;
            }
            if (!r) {
                sb_append(&out, "Rule not found");
            } else {
                if (prev) prev->next = r->next; else rules = r->next;
                if (rules_tail == r) rules_tail = prev;
                free_queries(r->queries);
                free(r);
                sb_append(&out, "Rule deleted");
            }
        }
    } else if (cmd == 'L' && bare) {
        char buf[64], ipbuf[16];
        for (rule_t *r = rules; r; r = r->next) {
            fmt_rule(buf, sizeof buf, r);
            sb_append(&out, "Rule: ");
            sb_append(&out, buf);
            sb_append(&out, "\n");
            for (query_t *q = r->queries; q; q = q->next) {
                fmt_ip(ipbuf, sizeof ipbuf, q->ip);
                snprintf(buf, sizeof buf, "Query: %s %u\n", ipbuf, q->port);
                sb_append(&out, buf);
            }
        }
        if (out.len) out.buf[--out.len] = '\0'; /* drop trailing newline */
    } else if (cmd == 'R' && bare) {
        for (request_t *q = requests; q; q = q->next) {
            sb_append(&out, q->text);
            if (q->next) sb_append(&out, "\n");
        }
    } else {
        sb_append(&out, "Illegal request");
    }

    if (!out.buf) sb_append(&out, "");
    return out.buf;
}

static char *handle(char *line) {
    pthread_mutex_lock(&lock);
    char *resp = process(line);
    pthread_mutex_unlock(&lock);
    return resp;
}

static void free_all(void) {
    while (rules) { rule_t *n = rules->next; free_queries(rules->queries); free(rules); rules = n; }
    while (requests) { request_t *n = requests->next; free(requests->text); free(requests); requests = n; }
    rules_tail = NULL;
    requests_tail = NULL;
}

/* ── Networking ─────────────────────────────────────────────────── */

static int write_all(int fd, const char *s, size_t n) {
    while (n) {
        ssize_t k = write(fd, s, n);
        if (k < 0) { if (errno == EINTR) continue; return -1; }
        s += k;
        n -= (size_t)k;
    }
    return 0;
}

static void *client_thread(void *arg) {
    int fd = (int)(intptr_t)arg;
    char line[MAX_LINE];
    size_t len = 0;
    ssize_t k;
    /* Read until newline, EOF, or buffer full. */
    while (len < sizeof line - 1 && (k = read(fd, line + len, sizeof line - 1 - len)) != 0) {
        if (k < 0) { if (errno == EINTR) continue; break; }
        len += (size_t)k;
        if (memchr(line, '\n', len)) break;
    }
    line[len] = '\0';
    char *nl = strchr(line, '\n');
    if (nl) *nl = '\0';

    char *resp = handle(line);
    if (resp) {
        write_all(fd, resp, strlen(resp));
        write_all(fd, "\n", 1);
        free(resp);
    }
    close(fd);
    return NULL;
}

static int serve(int port) {
    int sfd = socket(AF_INET, SOCK_STREAM, 0);
    if (sfd < 0) { perror("socket"); return 1; }
    int yes = 1;
    setsockopt(sfd, SOL_SOCKET, SO_REUSEADDR, &yes, sizeof yes);
    struct sockaddr_in addr = {0};
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = htonl(INADDR_ANY);
    addr.sin_port = htons((uint16_t)port);
    if (bind(sfd, (struct sockaddr *)&addr, sizeof addr) < 0) { perror("bind"); close(sfd); return 1; }
    if (listen(sfd, 64) < 0) { perror("listen"); close(sfd); return 1; }
    fprintf(stderr, "firewall server listening on port %d\n", port);

    for (;;) {
        int cfd = accept(sfd, NULL, NULL);
        if (cfd < 0) { if (errno == EINTR) continue; perror("accept"); break; }
        pthread_t t;
        if (pthread_create(&t, NULL, client_thread, (void *)(intptr_t)cfd) != 0) {
            close(cfd);
            continue;
        }
        pthread_detach(t);
    }
    close(sfd);
    return 1;
}

static int interactive(void) {
    char *line = NULL;
    size_t cap = 0;
    while (getline(&line, &cap, stdin) != -1) {
        char *resp = handle(line);
        if (!resp) { fprintf(stderr, "out of memory\n"); break; }
        puts(resp);
        free(resp);
    }
    free(line);
    free_all();
    return 0;
}

int main(int argc, char **argv) {
    signal(SIGPIPE, SIG_IGN);
    if (argc == 2 && strcmp(argv[1], "-i") == 0) return interactive();
    if (argc == 2) {
        unsigned long port;
        if (parse_uint(argv[1], strlen(argv[1]), 65535, &port) == 0 && port > 0)
            return serve((int)port);
    }
    fprintf(stderr, "usage: %s <port> | -i\n", argv[0]);
    return 2;
}
