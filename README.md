# rd-tty

A token-gated websocket terminal for the Remote Desk Android app.

* ttyd listens on loopback and runs a shell inside tmux, so the session
  survives a dropped connection.
* rd-tty-proxy.js exposes one public port, accepts a websocket only with a
  matching `?token=`, and forwards it to ttyd.

Environment:
* `RD_TOKEN` - the token the app must present (16+ chars).
* `PORT` - the public port the platform assigns.

The app points at `wss://<host>/ws?token=<token>`.
