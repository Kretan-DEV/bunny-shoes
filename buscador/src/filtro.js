// Regras do cliente ideal da J&T (C2C): quem gera muito pacote leve e posta nos Correios.
// Cada loja recebe uma nota e um motivo, para você entender por que entrou ou saiu.

// Área de atuação: só PB e PE (foco atual em PE).
const DDD_UF = {
  PB: ['83'], PE: ['81', '87'],
};
export const UFS_ALVO = Object.keys(DDD_UF);

const NICHOS_LEVES = /moda|roupa|lingerie|íntima|intima|fitness|infantil|jeans|pijama|acess[óo]rio|semijoia|joia|bijou|cosm[ée]tico|couro|bordad|renda|cal[çc]ado|sand[áa]lia|bolsa|bon[ée]|camis/i;
const ENVIA_BRASIL = /envi(o|amos)[^.]{0,25}(todo|todo o) ?(o )?brasil|entrega(mos)? para todo|para todo (o )?brasil|enviamos para todo/i;
const CORREIOS = /correios|sedex|\bpac\b/i;
const EXCURSAO = /excurs[ãa]o|excurs[õo]es|[ôo]nibus de compras|guia de excurs/i;
const ATACADO = /atacad|f[áa]brica|fabrica[çc][ãa]o pr[óo]pria|confec[çc][ãa]o|produ[çc][ãa]o pr[óo]pria|revenda/i;
const PESADO = /m[óo]ve(l|is)|gesso|rede(s)? de dormir|colch[ãa]o|eletrodom|pneu|material de constru/i;

/** Extrai celulares (com 9 na frente) de um texto livre. */
export function extrairCelulares(texto) {
  const achados = new Set();
  const re = /(?:\+?55\s*)?\(?\b(\d{2})\)?\s*9\s?(\d{4})[\s.-]?(\d{4})\b/g;
  for (const m of String(texto || '').matchAll(re)) achados.add(`55${m[1]}9${m[2]}${m[3]}`);
  return [...achados];
}

export function ufDoTelefone(tel) {
  const ddd = String(tel).replace(/\D/g, '').replace(/^55/, '').slice(0, 2);
  return Object.entries(DDD_UF).find(([, ddds]) => ddds.includes(ddd))?.[0] || null;
}

export function classificarVolume(seguidores = 0) {
  if (seguidores >= 100_000) return 'Muito alto';
  if (seguidores >= 20_000) return 'Alto';
  if (seguidores >= 5_000) return 'Médio';
  return 'Baixo';
}

/**
 * Avalia uma loja. Recebe o que tivermos dela (bio, site, anúncios, seguidores...).
 * @returns {{aprovada:boolean, nota:number, motivos:string[], telefone:string|null, uf:string|null, volume:string}}
 */
export function avaliarLoja(loja) {
  const texto = [loja.nome, loja.bio, loja.descricao, loja.categoria, loja.site, loja.anuncio].filter(Boolean).join(' \n ');
  const motivos = [];
  let nota = 0;

  const telefones = [loja.telefone, ...extrairCelulares(texto)].filter(Boolean).map(t => String(t).replace(/\D/g, ''));
  const telefone = telefones.find(t => /^(55)?\d{2}9\d{8}$/.test(t)) || null;
  const uf = loja.uf || (telefone && ufDoTelefone(telefone)) || null;
  const volume = classificarVolume(loja.seguidores);

  if (EXCURSAO.test(texto)) return { aprovada: false, nota: 0, motivos: ['Envia por excursão'], telefone, uf, volume };
  if (PESADO.test(texto)) return { aprovada: false, nota: 0, motivos: ['Produto pesado (acima de 10 kg)'], telefone, uf, volume };
  const dddFora = telefone && !ufDoTelefone(telefone);
  if (!loja.uf && dddFora) return { aprovada: false, nota: 0, motivos: ['Telefone de fora da região'], telefone, uf, volume };
  if (uf && !UFS_ALVO.includes(uf)) return { aprovada: false, nota: 0, motivos: [`Fora da região (${uf})`], telefone, uf, volume };

  if (ENVIA_BRASIL.test(texto)) { nota += 3; motivos.push('Envia para todo o Brasil'); }
  if (CORREIOS.test(texto)) { nota += 2; motivos.push('Cita Correios'); }
  if (NICHOS_LEVES.test(texto)) { nota += 2; motivos.push('Nicho de pacote leve'); }
  if (ATACADO.test(texto)) { nota += 2; motivos.push('Fábrica/atacado'); }
  nota += { 'Muito alto': 3, 'Alto': 2, 'Médio': 1, 'Baixo': 0 }[volume];
  if (loja.anunciosAtivos > 0) { nota += 1; motivos.push(`${loja.anunciosAtivos} anúncio(s) ativo(s)`); }
  if (!telefone) motivos.push('Sem WhatsApp (vai para "Procurando o WhatsApp")');

  // Precisa ter sinal de envio (Brasil ou Correios) e nota mínima 4.
  const aprovada = nota >= 4 && (ENVIA_BRASIL.test(texto) || CORREIOS.test(texto));
  return { aprovada, nota, motivos, telefone: telefone && (telefone.startsWith('55') ? telefone : '55' + telefone), uf, volume };
}
