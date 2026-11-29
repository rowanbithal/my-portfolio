CC ?= cc
CFLAGS ?= -Wall -Wextra -pthread -O2 -g

all: server client

server: server.c
	$(CC) $(CFLAGS) -o $@ server.c

client: client.c
	$(CC) $(CFLAGS) -o $@ client.c

clean:
	rm -rf server client *.dSYM

.PHONY: all clean
