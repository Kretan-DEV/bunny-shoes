// Painel do Bunny Shoes. Fala com o motor pela API local.
// No celular, troque MOTOR pelo endereço do PC na rede (ex.: http://192.168.0.10:3535).
const MOTOR = localStorage.getItem('motor') || location.origin;

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const api = (p, opt) => fetch(MOTOR + p, { headers: { 'Content-Type': 'application/json' }, ...opt }).then(r => r.json());

async function atualizar() {
  $('#hora').textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  try {
    const [status, fila, recebidas] = await Promise.all([api('/api/status'), api('/api/fila'), api('/api/mensagens-recebidas')]);

    $('#contas').innerHTML = Object.entries(status).map(([c, s]) => `
      <div class="conta"><b>${esc(c)}</b> <span class="${s.pronto ? 'ok' : 'off'}">${s.pronto ? 'conectada' : (s.qr ? 'escaneie o QR no PC' : 'desconectada')}</span>
      <div class="meta">${s.novosHoje} de ${s.limite} contatos novos hoje</div>
      ${s.qr ? `<p class="meta">No celular: WhatsApp → Aparelhos conectados → Conectar</p><img alt="QR" src="${MOTOR}/api/qr/${encodeURIComponent(c)}?t=${Date.now()}" width="220" height="220">` : ''}</div>`).join('');
    const sel = $('#contaSel');
    if (!sel.options.length) sel.innerHTML = Object.keys(status).map(c => `<option>${esc(c)}</option>`).join('');

    const pend = fila.filter(i => i.status === 'pendente');
    $('#pendentes').innerHTML = pend.length ? pend.map(i => `
      <div class="item"><div><b>${esc(i.nome || i.telefone)}</b> <span class="meta">pelo ${esc(i.conta)}</span>
      <div>${esc(i.texto)}</div></div>
      <div><button class="sim" data-a="${i.id}">Enviar</button> <button class="nao" data-r="${i.id}">Não</button></div></div>`).join('')
      : '<p class="vazio">Nada esperando aprovação.</p>';
    $('#aprovarTodos').hidden = pend.length < 2;

    const hoje = new Date().toISOString().slice(0, 10);
    const hist = fila.filter(i => ['enviado', 'erro', 'aprovado'].includes(i.status) && (i.enviadoEm || i.aprovadoEm || '').startsWith(hoje));
    $('#historico').innerHTML = hist.length ? hist.map(i => `
      <div class="item"><div><b>${esc(i.nome || i.telefone)}</b> <span class="meta">${esc(i.status)}${i.erro ? ' · ' + esc(i.erro) : ''}</span><div class="meta">${esc(i.texto)}</div></div></div>`).join('')
      : '<p class="vazio">Nada enviado hoje.</p>';

    const todas = Object.entries(recebidas).flatMap(([c, l]) => l.map(m => ({ ...m, conta: c })));
    $('#recebidas').innerHTML = todas.length ? todas.slice(0, 30).map(m => `
      <div class="item"><div><b>${esc(m.nome || m.de)}</b> <span class="meta">no ${esc(m.conta)} · ${new Date(m.quando).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
      <div>${esc(m.texto)}</div></div></div>`).join('') : '<p class="vazio">Nenhuma mensagem nova.</p>';
  } catch {
    $('#contas').innerHTML = '<p class="off">Motor desligado. Abra o programa Bunny Shoes no PC.</p>';
  }
}

document.addEventListener('click', async e => {
  const a = e.target.dataset.a, r = e.target.dataset.r;
  if (a) await api(`/api/fila/${a}/aprovar`, { method: 'POST' });
  if (r) await api(`/api/fila/${r}/recusar`, { method: 'POST' });
  if (a || r) atualizar();
});

$('#aprovarTodos').onclick = async () => {
  const fila = await api('/api/fila?status=pendente');
  if (!confirm(`Aprovar ${fila.length} envios?`)) return;
  for (const i of fila) await api(`/api/fila/${i.id}/aprovar`, { method: 'POST' });
  atualizar();
};

$('#nova').onsubmit = async e => {
  e.preventDefault();
  const dados = Object.fromEntries(new FormData(e.target));
  const r = await api('/api/fila', { method: 'POST', body: JSON.stringify(dados) });
  if (r.erro) alert(r.erro); else e.target.reset();
  atualizar();
};

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
atualizar();
setInterval(atualizar, 5000);
