// Fontes de busca pelo Apify (https://apify.com). Plano grátis: US$ 5 de crédito por mês.
// Precisa do APIFY_TOKEN no arquivo .env (Apify > Settings > API & Integrations).

const BASE = 'https://api.apify.com/v2/acts';

async function rodarAtor(ator, entrada) {
  const token = process.env.APIFY_TOKEN;
  if (!token) throw new Error('Falta APIFY_TOKEN no .env');
  const r = await fetch(`${BASE}/${ator.replace('/', '~')}/run-sync-get-dataset-items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(entrada),
  });
  if (!r.ok) throw new Error(`Apify ${ator}: ${r.status} ${await r.text()}`);
  return r.json();
}

/** Google Maps: lojas físicas, fábricas e atacados de uma cidade. */
export async function buscarGoogleMaps({ termos, cidade, maximo = 40 }) {
  const itens = await rodarAtor('compass/crawler-google-places', {
    searchStringsArray: termos,
    locationQuery: `${cidade}, Brasil`,
    maxCrawledPlacesPerSearch: maximo,
    language: 'pt-BR',
  });
  return itens.map(p => ({
    fonte: 'google-maps',
    nome: p.title,
    telefone: p.phoneUnformatted || p.phone,
    site: p.website,
    cidade: p.city || cidade,
    uf: p.state && p.state.length === 2 ? p.state : undefined,
    categoria: p.categoryName,
    descricao: [p.description, ...(p.categories || [])].filter(Boolean).join(' '),
    avaliacoes: p.reviewsCount,
    link: p.url,
  }));
}

/** Google com site:instagram.com: acha perfis de loja que falam em "envio para todo o Brasil". */
export async function buscarPerfisInstagram({ cidade, nichos = ['moda', 'atacado'], paginas = 2 }) {
  const consultas = nichos.map(n => `site:instagram.com "${cidade}" ${n} "enviamos para todo o Brasil"`);
  const res = await rodarAtor('apify/google-search-scraper', {
    queries: consultas.join('\n'), maxPagesPerQuery: paginas, countryCode: 'br', languageCode: 'pt-BR',
  });
  const perfis = new Set();
  for (const pagina of res) for (const o of pagina.organicResults || []) {
    const m = /instagram\.com\/([A-Za-z0-9_.]+)\/?/.exec(o.url || '');
    if (m && !['p', 'reel', 'explore', 'stories'].includes(m[1])) perfis.add(m[1].toLowerCase());
  }
  return [...perfis];
}

/** Dados do perfil: bio, seguidores, link e telefone comercial. */
export async function detalharInstagram(usuarios) {
  if (!usuarios.length) return [];
  const itens = await rodarAtor('apify/instagram-profile-scraper', { usernames: usuarios });
  return itens.map(p => ({
    fonte: 'instagram',
    nome: p.fullName || p.username,
    instagram: p.username,
    bio: p.biography,
    site: p.externalUrl,
    telefone: p.businessPhoneNumber || p.public_phone_number,
    categoria: p.businessCategoryName,
    seguidores: p.followersCount,
    posts: p.postsCount,
    link: `https://instagram.com/${p.username}`,
  }));
}
