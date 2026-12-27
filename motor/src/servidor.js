// API local do motor. O painel (PWA) e o Bunny Shoes conversam com ela.
// Roda só no seu PC: http://localhost:3535

import express from 'express';
import qrcode from 'qrcode';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Fila, STATUS, saudacao } from './fila.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * @param {object} cfg
 * @param {Record<string, ReturnType<import('./whatsapp.js').criarWhatsApp>>} cfg.contas  ex.: { '8770': wpp }
 * @param {Fila} cfg.fila
 */
export function criarServidor({ contas, fila }) {
  const app = express();
  app.use(express.json());

  // Deixa o painel e o Bunny Shoes (claude.ai) chamarem a API.
  app.use((req, res, next) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    res.set('Access-Control-Allow-Methods', 'GET,POST');
    res.set('Access-Control-Allow-Private-Network', 'true');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  app.use('/', express.static(path.join(__dirname, '..', '..', 'painel')));

  app.get('/api/status', (req, res) => {
    res.json(Object.fromEntries(Object.entries(contas).map(([conta, w]) => [conta, {
      pronto: w.estado.pronto,
      qr: w.estado.qr,
      novosHoje: fila.novosHoje(conta),
      limite: fila.limiteDiario,
    }])));
  });

  // QR Code da conta como imagem, para escanear pelo painel.
  app.get('/api/qr/:conta', async (req, res) => {
    const qr = contas[req.params.conta]?.estado.qr;
    if (!qr) return res.sendStatus(404);
    res.type('png').send(await qrcode.toBuffer(qr, { width: 260, margin: 1 }));
  });

  app.get('/api/mensagens-recebidas', (req, res) => {
    res.json(Object.fromEntries(Object.entries(contas).map(([c, w]) => [c, w.estado.naoLidas])));
  });

  app.get('/api/fila', (req, res) => res.json(fila.listar(req.query.status)));

  // Põe na fila (fica PENDENTE até você aprovar).
  app.post('/api/fila', (req, res) => {
    try {
      const { telefone, nome, conta, tipo } = req.body;
      const texto = tipo === 'saudacao' ? saudacao() : req.body.texto;
      res.json(fila.adicionar({ telefone, nome, conta, texto, contatoNovo: tipo === 'saudacao' }));
    } catch (e) { res.status(400).json({ erro: e.message }); }
  });

  app.post('/api/fila/:id/aprovar', (req, res) => {
    try { res.json(fila.aprovar(req.params.id)); } catch (e) { res.status(400).json({ erro: e.message }); }
  });
  app.post('/api/fila/:id/recusar', (req, res) => {
    try { res.json(fila.recusar(req.params.id)); } catch (e) { res.status(400).json({ erro: e.message }); }
  });

  return app;
}

/**
 * Laço de envio: a cada rodada pega 1 aprovado por conta e manda,
 * com intervalo aleatório (20 a 60 s) para parecer gente e evitar bloqueio.
 */
export function iniciarEnvios({ contas, fila, intervaloMin = 20_000, intervaloMax = 60_000 }) {
  let parado = false;
  async function rodada() {
    for (const [conta, w] of Object.entries(contas)) {
      if (!w.estado.pronto) continue;
      const item = fila.proximo(conta);
      if (!item) continue;
      try {
        if (item.contatoNovo && await w.temConversa(item.telefone)) {
          fila.marcarErro(item.id, 'Já existe conversa: saudação não enviada');
          continue;
        }
        await w.enviar(item.telefone, item.texto);
        fila.marcarEnviado(item.id);
      } catch (e) {
        fila.marcarErro(item.id, e.message);
      }
    }
    if (!parado) setTimeout(rodada, intervaloMin + Math.random() * (intervaloMax - intervaloMin));
  }
  rodada();
  return () => { parado = true; };
}

export { Fila, STATUS };
