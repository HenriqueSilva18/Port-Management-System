FROM debian:bullseye-slim

RUN apt-get update && \
    apt-get install -y swi-prolog curl unzip && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /usr/src/app

# Download Swagger UI
RUN curl -L https://github.com/swagger-api/swagger-ui/archive/refs/tags/v5.10.3.tar.gz -o swagger-ui.tar.gz && \
    tar -xzf swagger-ui.tar.gz && \
    mv swagger-ui-5.10.3/dist swagger-ui && \
    rm -rf swagger-ui-5.10.3 swagger-ui.tar.gz

COPY server.pl .

EXPOSE 5050

CMD ["swipl", "-s", "server.pl", "-g", "server(5050),thread_get_message(quit)"]