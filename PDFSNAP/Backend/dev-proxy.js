const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');

// Pas deze URL aan als live-server op een andere poort draait
const LIVE_SERVER_URL = 'http://localhost:8080';

const app = express();

// 1) Serve /components schoon (zonder live-server injectie)
app.use(
  '/components',
  express.static(path.join(__dirname, '..', 'Frontend', 'components'))
);

// 2) Alle andere routes proxy'en we door naar live-server
app.use(
  '/',
  createProxyMiddleware({
    target: LIVE_SERVER_URL,
    changeOrigin: true,
    ws: true,            // voor HMR over WebSocket
    logLevel: 'warn'
  })
);

const PORT = 4000;
app.listen(PORT, () => {
  console.log(`Dev-proxy draait op http://localhost:${PORT}`);
  console.log(`• /components ⇒ statisch geserveerd`);
  console.log(`• alle andere routes ⇒ proxy naar ${LIVE_SERVER_URL}`);
});
