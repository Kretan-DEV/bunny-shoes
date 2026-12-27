// Programa para Windows (Electron). Abre uma janela com o painel e
// mantém o motor do WhatsApp rodando enquanto o programa estiver aberto.

import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { criarWhatsApp } from './whatsapp.js';
import { criarServidor, iniciarEnvios, Fila } from './servidor.js';

// O .env fica na raiz do projeto (bunny-shoes/.env).
dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '.env') });

const PORTA = Number(process.env.PORTA || 3535);
const CONTAS = (process.env.CONTAS || '8770').split(',').map(s => s.trim()).filter(Boolean);

app.whenReady().then(async () => {
  const pastaDados = path.join(app.getPath('userData'), 'dados');
  const fila = new Fila({
    arquivo: path.join(pastaDados, 'fila.json'),
    limiteDiario: Number(process.env.LIMITE_DIARIO || 35),
  });

  const contas = Object.fromEntries(CONTAS.map(c => [c, criarWhatsApp({ conta: c })]));
  Object.values(contas).forEach(w => w.iniciar());

  criarServidor({ contas, fila }).listen(PORTA, () => console.log(`Motor em http://localhost:${PORTA}`));
  iniciarEnvios({ contas, fila });

  const janela = new BrowserWindow({ width: 1200, height: 800, title: 'Bunny Shoes' });
  janela.loadURL(`http://localhost:${PORTA}`);
});

app.on('window-all-closed', () => app.quit());
