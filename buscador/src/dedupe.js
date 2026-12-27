// Evita mandar para a E.D.I.T.H uma loja que já está no Bunny Shoes.
// Compara pelo Instagram e pelos 8 últimos dígitos do telefone.
import fs from 'node:fs';

const ult8 = t => String(t || '').replace(/\D/g, '').slice(-8);
const normIg = s => String(s || '').toLowerCase().replace(/^@/, '').replace(/.*instagram\.com\//, '').replace(/\/.*$/, '');

/** Lê a exportação do CRM (lista de documentos com instagram/telefone). */
export function carregarCRM(arquivo) {
  const docs = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  const lista = Array.isArray(docs) ? docs : Object.values(docs);
  return {
    igs: new Set(lista.map(d => normIg(d.instagram)).filter(Boolean)),
    tels: new Set(lista.map(d => ult8(d.telefone)).filter(t => t.length === 8)),
  };
}

export function ehRepetida(loja, crm) {
  const ig = normIg(loja.instagram);
  const t = ult8(loja.telefone);
  return (ig && crm.igs.has(ig)) || (t.length === 8 && crm.tels.has(t));
}
