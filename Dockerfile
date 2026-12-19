FROM node:20-slim
RUN apt-get update && apt-get install -y --no-install-recommends ttyd tmux bash ca-certificates \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY rd-tty-proxy.js /app/
ENV RD_TTYD_PORT=7681
ENV RD_TOKENS=/tmp/rd-tokens
# ttyd on loopback, shell lives in tmux so it survives a dropped connection
CMD ["bash","-lc","touch /tmp/rd-tokens; ttyd -i 127.0.0.1 -p 7681 -W -t titleFixed=server tmux new -A -s main bash -l & exec node /app/rd-tty-proxy.js"]
