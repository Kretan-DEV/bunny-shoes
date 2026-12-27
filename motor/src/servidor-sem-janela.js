// Mesmo motor, sem a janela do Electron (bom para deixar rodando em segundo plano).
// Uso: npm run servidor -w motor   →  abra http://localhost:3535
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import qrcode from 'qrcode';
import { exec } from 'node:child_process';
import { criarWhatsApp } from './whatsapp.js';
import { criarServidor, iniciarEnvios, Fila } from './servidor.js';

// O .env fica na raiz do projeto (bunny-shoes/.env).
dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '.env') });

const PORTA = Number(process.env.PORTA || 3535);
const CONTAS = (process.env.CONTAS || '8770').split(',').map(s => s.trim()).filter(Boolean);

const fila = new Fila({
  arquivo: path.resolve('dados', 'fila.json'),
  limiteDiario: Number(process.env.LIMITE_DIARIO || 35),
});

const contas = Object.fromEntries(CONTAS.map(c => [c, criarWhatsApp({
  conta: c,
  aoMudarEstado: async e => {
    if (e.qr) console.log(`\nConta ${c}: escaneie o QR\n` + await qrcode.toString(e.qr, { type: 'terminal', small: true }));
    if (e.pronto) console.log(`Conta ${c}: conectada`);
  },
})]));
Object.values(contas).forEach(w => w.iniciar());

criarServidor({ contas, fila }).listen(PORTA, () => {
  const url = `http://localhost:${PORTA}`;
  console.log(`Motor ligado. Painel: ${url}  (deixe esta janela aberta)`);
  // Abre o painel no navegador padrão.
  const abrir = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open ${url}` : `xdg-open ${url}`;
  exec(abrir, () => {});
});
iniciarEnvios({ contas, fila });
