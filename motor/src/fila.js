// Fila de envios do Bunny Shoes.
// Regra de ouro: nada sai sem aprovação do Matheus, e cada número
// manda no máximo LIMITE_DIARIO contatos NOVOS por dia (padrão 35).

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const STATUS = Object.freeze({
  PENDENTE: 'pendente',   // esperando o "sim" do Matheus
  APROVADO: 'aprovado',   // aprovado, aguardando a vez de sair
  ENVIADO: 'enviado',
  RECUSADO: 'recusado',
  ERRO: 'erro',
});

/** Hoje no fuso de São Paulo, formato AAAA-MM-DD. */
export function hojeSP(data = new Date()) {
  return data.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

/** Deixa só dígitos e garante o 55 do Brasil na frente. */
export function normalizarTelefone(tel) {
  let d = String(tel || '').replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) d = '55' + d;
  if (!/^55\d{10,11}$/.test(d)) throw new Error(`Telefone inválido: ${tel}`);
  return d;
}

/** Saudação conforme a hora de São Paulo. */
export function saudacao(data = new Date()) {
  const h = Number(data.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo', hour: 'numeric', hour12: false }));
  if (h < 12) return 'Bom dia!';
  if (h < 18) return 'Boa tarde!';
  return 'Boa noite!';
}

export class Fila {
  /**
   * @param {object} opcoes
   * @param {string} opcoes.arquivo  onde a fila é salva (JSON)
   * @param {number} [opcoes.limiteDiario=35]
   */
  constructor({ arquivo, limiteDiario = 35 }) {
    this.arquivo = arquivo;
    this.limiteDiario = limiteDiario;
    this.itens = [];
    if (arquivo && fs.existsSync(arquivo)) {
      this.itens = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
    }
  }

  salvar() {
    if (!this.arquivo) return;
    fs.mkdirSync(path.dirname(this.arquivo), { recursive: true });
    fs.writeFileSync(this.arquivo, JSON.stringify(this.itens, null, 2));
  }

  /**
   * Coloca uma mensagem na fila como PENDENTE.
   * @param {{telefone:string, nome?:string, texto:string, conta:string, contatoNovo?:boolean}} m
   */
  adicionar({ telefone, nome = '', texto, conta, contatoNovo = false }) {
    if (!texto?.trim()) throw new Error('Mensagem vazia');
    if (!conta) throw new Error('Informe a conta (ex.: 2571 ou 8770)');
    const tel = normalizarTelefone(telefone);
    const repetido = this.itens.find(i => i.telefone === tel && i.texto === texto &&
      [STATUS.PENDENTE, STATUS.APROVADO].includes(i.status));
    if (repetido) return repetido;
    const item = {
      id: crypto.randomUUID(), telefone: tel, nome, texto, conta, contatoNovo,
      status: STATUS.PENDENTE, criadoEm: new Date().toISOString(),
    };
    this.itens.push(item);
    this.salvar();
    return item;
  }

  listar(status) {
    return status ? this.itens.filter(i => i.status === status) : [...this.itens];
  }

  #mudar(id, de, para, extra = {}) {
    const item = this.itens.find(i => i.id === id);
    if (!item) throw new Error(`Item ${id} não existe`);
    if (!de.includes(item.status)) throw new Error(`Item está "${item.status}", não pode virar "${para}"`);
    Object.assign(item, { status: para, ...extra });
    this.salvar();
    return item;
  }

  aprovar(id) { return this.#mudar(id, [STATUS.PENDENTE], STATUS.APROVADO, { aprovadoEm: new Date().toISOString() }); }
  recusar(id) { return this.#mudar(id, [STATUS.PENDENTE, STATUS.APROVADO], STATUS.RECUSADO); }
  marcarEnviado(id) { return this.#mudar(id, [STATUS.APROVADO], STATUS.ENVIADO, { enviadoEm: new Date().toISOString() }); }
  marcarErro(id, motivo) { return this.#mudar(id, [STATUS.APROVADO], STATUS.ERRO, { erro: String(motivo) }); }

  /** Quantos contatos NOVOS a conta já recebeu hoje. */
  novosHoje(conta, agora = new Date()) {
    const hoje = hojeSP(agora);
    return this.itens.filter(i => i.conta === conta && i.contatoNovo && i.status === STATUS.ENVIADO &&
      i.enviadoEm && hojeSP(new Date(i.enviadoEm)) === hoje).length;
  }

  /** Próximo aprovado que pode sair agora, respeitando o limite diário. */
  proximo(conta, agora = new Date()) {
    const cheio = this.novosHoje(conta, agora) >= this.limiteDiario;
    return this.itens.find(i => i.conta === conta && i.status === STATUS.APROVADO && !(i.contatoNovo && cheio)) || null;
  }
}
