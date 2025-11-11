FROM debian:bullseye-slim

RUN apt-get update && \
    apt-get install -y swi-prolog && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /usr/src/app

COPY server.pl .

EXPOSE 5050

CMD ["swipl", "-s", "server.pl", "-g", "server(5050),thread_get_message(quit)"]