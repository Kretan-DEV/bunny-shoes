// Service worker mínimo: deixa o painel instalável. A API sempre vai à rede.
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('fetch', () => {});
