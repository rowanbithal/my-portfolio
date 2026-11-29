/*
 * Firewall Configuration Manager — reference client (rebuild).
 *
 *   ./client <host> <port> <request...>
 *   e.g. ./client localhost 2200 A 147.188.192.0-147.188.255.255 0-1023
 *
 * Sends one request line, prints the server's response, exits.
 */
#define _POSIX_C_SOURCE 200809L

#include <netdb.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <unistd.h>

int main(int argc, char **argv) {
    if (argc < 4) {
        fprintf(stderr, "usage: %s <host> <port> <request...>\n", argv[0]);
        return 2;
    }

    char line[1024] = "";
    for (int i = 3; i < argc; i++) {
        if (strlen(line) + strlen(argv[i]) + 2 >= sizeof line) {
            fprintf(stderr, "request too long\n");
            return 2;
        }
        if (i > 3) strcat(line, " ");
        strcat(line, argv[i]);
    }
    strcat(line, "\n");

    struct addrinfo hints = {0}, *res, *ai;
    hints.ai_family = AF_UNSPEC;
    hints.ai_socktype = SOCK_STREAM;
    int rc = getaddrinfo(argv[1], argv[2], &hints, &res);
    if (rc != 0) {
        fprintf(stderr, "getaddrinfo: %s\n", gai_strerror(rc));
        return 1;
    }
    int fd = -1;
    for (ai = res; ai; ai = ai->ai_next) {
        fd = socket(ai->ai_family, ai->ai_socktype, ai->ai_protocol);
        if (fd < 0) continue;
        if (connect(fd, ai->ai_addr, ai->ai_addrlen) == 0) break;
        close(fd);
        fd = -1;
    }
    freeaddrinfo(res);
    if (fd < 0) {
        perror("connect");
        return 1;
    }

    size_t len = strlen(line), off = 0;
    while (off < len) {
        ssize_t k = write(fd, line + off, len - off);
        if (k <= 0) { perror("write"); close(fd); return 1; }
        off += (size_t)k;
    }
    shutdown(fd, SHUT_WR);

    char buf[4096];
    ssize_t k;
    while ((k = read(fd, buf, sizeof buf)) > 0) fwrite(buf, 1, (size_t)k, stdout);
    close(fd);
    return 0;
}
