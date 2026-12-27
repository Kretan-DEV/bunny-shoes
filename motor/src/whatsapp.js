// Liga o motor ao WhatsApp Web usando a biblioteca whatsapp-web.js.
// Na primeira vez aparece um QR Code: escaneie com o celular do número
// (WhatsApp > Aparelhos conectados). A sessão fica salva em .wwebjs_auth/.

import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;

export function criarWhatsApp({ conta, aoMudarEstado = () => {} }) {
  const client = new Client({
    authStrategy: new LocalAuth({ clientId: `conta-${conta}` }),
    puppeteer: { headless: true, args: ['--no-sandbox'] },
  });

  const estado = { conta, pronto: false, qr: null, naoLidas: [] };

  client.on('qr', qr => { estado.qr = qr; aoMudarEstado(estado); });
  client.on('ready', () => { estado.pronto = true; estado.qr = null; aoMudarEstado(estado); });
  client.on('disconnected', () => { estado.pronto = false; aoMudarEstado(estado); });

  // Toda mensagem que chega vira um aviso no painel (não respondemos sozinhos).
  client.on('message', async msg => {
    if (msg.fromMe || msg.from.endsWith('@g.us')) return;
    const contato = await msg.getContact();
    estado.naoLidas.unshift({
      de: msg.from.replace('@c.us', ''),
      nome: contato.pushname || contato.name || '',
      texto: msg.type === 'chat' ? msg.body : `[${msg.type}]`,
      quando: new Date(msg.timestamp * 1000).toISOString(),
    });
    estado.naoLidas = estado.naoLidas.slice(0, 200);
    aoMudarEstado(estado);
  });

  /** Já existe conversa com esse número? (regra: saudação só para quem nunca falou) */
  async function temConversa(telefone) {
    try {
      const chat = await client.getChatById(`${telefone}@c.us`);
      const msgs = await chat.fetchMessages({ limit: 1 });
      return msgs.length > 0;
    } catch {
      return false;
    }
  }

  async function enviar(telefone, texto) {
    const id = await client.getNumberId(telefone);
    if (!id) throw new Error('Número não tem WhatsApp');
    await client.sendMessage(id._serialized, texto);
  }

  return { client, estado, iniciar: () => client.initialize(), temConversa, enviar };
}
