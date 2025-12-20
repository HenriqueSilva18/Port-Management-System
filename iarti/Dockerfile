FROM debian:bullseye-slim

# Install dependencies
RUN apt-get update && \
    apt-get install -y swi-prolog curl unzip git && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /usr/src/app

# Download Swagger UI
RUN curl -L https://github.com/swagger-api/swagger-ui/archive/refs/tags/v5.10.3.tar.gz -o swagger-ui.tar.gz && \
    tar -xzf swagger-ui.tar.gz && \
    mv swagger-ui-5.10.3/dist swagger-ui && \
    rm -rf swagger-ui-5.10.3 swagger-ui.tar.gz

# prolog_stack installation removed to solve build issues.
# The server will function correctly without it.

COPY server.pl .
COPY lapr5/ /usr/src/app/lapr5/
COPY algorithm/ /usr/src/app/algorithm/
COPY scheduling/ /usr/src/app/scheduling/
COPY data/ /usr/src/app/data/

EXPOSE 5050

# Correctly start the server and keep the container running
CMD ["swipl", "-s", "server.pl", "-g", "server(5050)"]