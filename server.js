'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const rules = require('./multiplayer.js');

function createServer(options = {}) {
  const dataFile = options.dataFile || process.env.SCOUNDREL_DATA || path.join(__dirname, '.scoundrel-matches.json');
  const matches = fs.existsSync(dataFile) ? JSON.parse(fs.readFileSync(dataFile, 'utf8')) : {};
  const random = () => crypto.randomInt(0, 9000000) / 9000000;
  const secret = () => crypto.randomBytes(24).toString('hex');

  function save() {
    fs.writeFileSync(`${dataFile}.tmp`, JSON.stringify(matches), { mode: 0o600 });
    fs.renameSync(`${dataFile}.tmp`, dataFile);
  }

  function respond(response, status, data) {
    response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    response.end(JSON.stringify(data));
  }

  async function body(request) {
    let data = '';
    for await (const chunk of request) {
      data += chunk;
      if (data.length > 8192) throw new Error('Request is too large.');
    }
    try { return JSON.parse(data); } catch { throw new Error('Invalid request.'); }
  }

  function authorize(request) {
    const record = matches[request.headers['x-match-id']];
    const token = (request.headers.authorization || '').replace(/^Bearer /, '');
    const player = record && ['host', 'guest'].find((seat) => record.tokens[seat] && record.tokens[seat] === token);
    if (!player) throw new Error('Match not found or access denied.');
    return { record, player };
  }

  const server = http.createServer(async (request, response) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    try {
      if (request.method === 'POST' && pathname === '/api/matches') {
        const input = await body(request);
        const match = rules.createMatch(input.mode, input.side);
        const id = secret();
        const token = secret();
        const invite = secret();
        matches[id] = { match, invite, tokens: { host: token, guest: null } };
        save();
        return respond(response, 201, { id, token, invite, state: rules.view(match, 'host') });
      }
      if (request.method === 'POST' && pathname === '/api/join') {
        const input = await body(request);
        const entry = Object.entries(matches).find(([, record]) => record.invite === input.invite && !record.tokens.guest);
        if (!entry || typeof input.invite !== 'string') throw new Error('Invitation not found or already used.');
        const [id, record] = entry;
        const token = secret();
        rules.joinMatch(record.match, random);
        record.tokens.guest = token;
        record.invite = null;
        save();
        return respond(response, 200, { id, token, state: rules.view(record.match, 'guest') });
      }
      if (request.method === 'GET' && pathname === '/api/state') {
        const { record, player } = authorize(request);
        return respond(response, 200, { state: rules.view(record.match, player), invite: player === 'host' ? record.invite : null });
      }
      if (request.method === 'POST' && pathname === '/api/action') {
        const input = await body(request);
        const { record, player } = authorize(request);
        rules.act(record.match, player, input, random);
        save();
        return respond(response, 200, { state: rules.view(record.match, player) });
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') return respond(response, 404, { error: 'Not found.' });
      const file = pathname === '/' ? 'index.html' : pathname.slice(1);
      const allowed = /^(index\.html|table\.css|game\.js|replay\.js|replay-ui\.js|sound\.js|progress\.js|analytics\.js|locale\.js|experience\.js|app\.js|multiplayer\.js|demo-opponent\.js|online\.js|controller\.js|effects\.bundle\.js|pwa\.js|service-worker\.js|manifest\.webmanifest|favicon\.svg|assets\/[a-zA-Z0-9_-]+\.(jpg|png))$/.test(file);
      if (!allowed) return respond(response, 404, { error: 'Not found.' });
      const extension = path.extname(file);
      const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json; charset=utf-8' };
      const content = fs.readFileSync(path.join(__dirname, file));
      response.writeHead(200, { 'Content-Type': types[extension], 'X-Content-Type-Options': 'nosniff' });
      response.end(request.method === 'HEAD' ? undefined : content);
    } catch (error) {
      if (!response.headersSent) respond(response, 400, { error: error.code === 'ENOENT' ? 'Not found.' : error.message });
    }
  });
  return server;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  createServer().listen(port, '0.0.0.0', () => console.log(`Scoundrel is running on http://localhost:${port}`));
}

module.exports = { createServer };