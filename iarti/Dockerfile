# Imagem base (Debian + SWI-Prolog)
FROM debian:bullseye-slim

# Instalar o SWI-Prolog
RUN apt-get update && \
    apt-get install -y swi-prolog && \
    rm -rf /var/lib/apt/lists/*

# Definir diretório de trabalho
WORKDIR /usr/src/app

# Copiar o ficheiro server.pl para dentro da imagem
COPY server.pl .

# Expor a porta usada pelo servidor
EXPOSE 5050

# Manter o servidor ativo (sem sair)
# Note: The server is initialized with port 5050 in server.pl
CMD ["swipl", "-s", "server.pl", "-g", "server(5050),thread_get_message(quit)"]
