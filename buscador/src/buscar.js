// Uso: npm run buscar -- --cidade "Surubim" --uf PE --nichos "moda,jeans,atacado"
// Opcional: --crm crm.json (exportação do Bunny Shoes, para não repetir lojas)
// Resultado: candidatos-<cidade>.json no formato da E.D.I.T.H (decisao pendente/buscando).
import 'dotenv/config';
import fs from 'node:fs';
import { parseArgs } from 'node:util';
import { buscarGoogleMaps, buscarPerfisInstagram, detalharInstagram } from './apify.js';
import { avaliarLoja } from './filtro.js';
import { carregarCRM, ehRepetida } from './dedupe.js';

const { values: a } = parseArgs({ options: {
  cidade: { type: 'string' }, uf: { type: 'string' }, nichos: { type: 'string', default: 'moda,atacado,confecção' },
  crm: { type: 'string' }, maximo: { type: 'string', default: '30' },
} });
if (!a.cidade) { console.error('Informe --cidade'); process.exit(1); }

const nichos = a.nichos.split(',').map(s => s.trim());
const crm = a.crm ? carregarCRM(a.crm) : null;
const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

console.log(`Buscando em ${a.cidade}...`);
const [maps, usuarios] = await Promise.all([
  buscarGoogleMaps({ termos: nichos.map(n => `${n} atacado`), cidade: a.cidade, maximo: Number(a.maximo) }).catch(e => (console.warn(e.message), [])),
  buscarPerfisInstagram({ cidade: a.cidade, nichos }).catch(e => (console.warn(e.message), [])),
]);
const insta = await detalharInstagram(usuarios.slice(0, Number(a.maximo))).catch(e => (console.warn(e.message), []));

const candidatos = [], fora = [];
for (const loja of [...insta, ...maps]) {
  loja.uf ||= a.uf;
  if (crm && ehRepetida(loja, crm)) continue;
  const r = avaliarLoja(loja);
  const doc = {
    nome: loja.nome, cidade: loja.cidade || a.cidade, uf: r.uf || a.uf, instagram: loja.instagram || '',
    telefone: r.telefone || '', volume: r.volume, evidencia: r.motivos.join('; '),
    decisao: r.telefone ? 'pendente' : 'buscando', data: hoje, link: loja.link || loja.site || '', nota: r.nota, fonte: loja.fonte,
  };
  (r.aprovada ? candidatos : fora).push(doc);
}
candidatos.sort((x, y) => y.nota - x.nota);

const arq = `candidatos-${a.cidade.toLowerCase().replace(/\s+/g, '-')}.json`;
fs.writeFileSync(arq, JSON.stringify({ candidatos, fora }, null, 2));
console.log(`${candidatos.length} candidatos (${candidatos.filter(c => c.telefone).length} com WhatsApp), ${fora.length} de fora → ${arq}`);
