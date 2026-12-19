#!/usr/bin/env node
// Token-gated websocket proxy in front of ttyd.
// Public $PORT -> this proxy -> 127.0.0.1:7681 (ttyd)
// Accepts a websocket only when ?token= matches RD_TOKEN (or the allowlist).
const http = require('http');
const fs = require('fs');
const net = require('net');
const crypto = require('crypto');

const LISTEN = parseInt(process.env.PORT || process.env.RD_PORT || '4433', 10);
const TTYD_PORT = parseInt(process.env.RD_TTYD_PORT || '7681', 10);
const TOKENS_FILE = process.env.RD_TOKENS || '/tmp/rd-tokens';
const ENV_TOKEN = process.env.RD_TOKEN || '';

function log() {
  console.log(new Date().toISOString(), Array.prototype.join.call(arguments, ' '));
}

function same(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  try { return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b)); } catch (e) { return false; }
}

function allowed(token) {
  if (!token || token.length < 16) return false;
  if (ENV_TOKEN && same(token, ENV_TOKEN)) return true;
  try {
    const lines = fs.readFileSync(TOKENS_FILE, 'utf8').split('\n');
    return lines.some(function (l) { return same(l.trim(), token); });
  } catch (e) {
    return false;
  }
}

const server = http.createServer(function (req, res) {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('rd-tty ok\n');
});

server.on('upgrade', function (req, socket) {
  let token = '';
  try { token = new URL(req.url, 'http://x').searchParams.get('token') || ''; } catch (e) { token = ''; }
  if (!allowed(token)) {
    socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
    socket.destroy();
    log('rejected websocket from', req.socket.remoteAddress);
    return;
  }
  const up = net.connect(TTYD_PORT, '127.0.0.1', function () {
    up.write('GET /ws HTTP/1.1\r\nHost: 127.0.0.1:' + TTYD_PORT + '\r\n' +
      'Upgrade: websocket\r\nConnection: Upgrade\r\n' +
      'Sec-WebSocket-Key: ' + req.headers['sec-websocket-key'] + '\r\n' +
      'Sec-WebSocket-Version: 13\r\n' +
      (req.headers.origin ? 'Origin: ' + req.headers.origin + '\r\n' : '') + '\r\n');
    up.pipe(socket);
    socket.pipe(up);
  });
  up.on('error', function () { socket.destroy(); });
  socket.on('error', function () { up.destroy(); });
  log('websocket accepted');
});

server.listen(LISTEN, '0.0.0.0', function () { log('proxy on', LISTEN); });
