import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Fila, STATUS, normalizarTelefone, saudacao } from '../src/fila.js';

test('normaliza telefone e coloca 55', () => {
  assert.equal(normalizarTelefone('(81) 98739-4228'), '5581987394228');
  assert.equal(normalizarTelefone('+55 83 9646-2571'), '558396462571');
  assert.throws(() => normalizarTelefone('123'));
});

test('nada sai sem aprovação', () => {
  const f = new Fila({});
  f.adicionar({ telefone: '81987394228', texto: 'Boa tarde!', conta: '8770', contatoNovo: true });
  assert.equal(f.proximo('8770'), null);
});

test('aprovado sai e conta no limite diário', () => {
  const f = new Fila({ limiteDiario: 2 });
  for (const t of ['81911111111', '81922222222', '81933333333']) {
    const i = f.adicionar({ telefone: t, texto: 'Boa tarde!', conta: '8770', contatoNovo: true });
    f.aprovar(i.id);
  }
  f.marcarEnviado(f.proximo('8770').id);
  f.marcarEnviado(f.proximo('8770').id);
  assert.equal(f.novosHoje('8770'), 2);
  assert.equal(f.proximo('8770'), null, 'limite de 2 atingido');
});

test('resposta a quem já conversa não gasta o limite', () => {
  const f = new Fila({ limiteDiario: 0 });
  const i = f.adicionar({ telefone: '81944444444', texto: 'Correios ou transportadora?', conta: '2571' });
  f.aprovar(i.id);
  assert.equal(f.proximo('2571')?.id, i.id);
});

test('não duplica a mesma mensagem pendente', () => {
  const f = new Fila({});
  const a = f.adicionar({ telefone: '81955555555', texto: 'Oi', conta: '8770' });
  const b = f.adicionar({ telefone: '81955555555', texto: 'Oi', conta: '8770' });
  assert.equal(a.id, b.id);
  assert.equal(f.listar(STATUS.PENDENTE).length, 1);
});

test('saudação pela hora de São Paulo', () => {
  assert.equal(saudacao(new Date('2026-12-27T12:00:00Z')), 'Bom dia!');   // 09h SP
  assert.equal(saudacao(new Date('2026-12-27T18:00:00Z')), 'Boa tarde!'); // 15h SP
  assert.equal(saudacao(new Date('2026-12-27T23:00:00Z')), 'Boa noite!'); // 20h SP
});
