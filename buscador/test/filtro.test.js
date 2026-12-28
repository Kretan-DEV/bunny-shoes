import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avaliarLoja, extrairCelulares, ufDoTelefone } from '../src/filtro.js';
import { ehRepetida } from '../src/dedupe.js';

test('acha celular na bio', () => {
  assert.deepEqual(extrairCelulares('Pedidos (81) 99876-5432 ☎'), ['5581998765432']);
  assert.deepEqual(extrairCelulares('fixo (81) 3333-4444'), []);
});

test('DDD vira estado', () => {
  assert.equal(ufDoTelefone('5587991234567'), 'PE');
  assert.equal(ufDoTelefone('83996462571'), 'PB');
  assert.equal(ufDoTelefone('5511999999999'), null);
});

test('fábrica de moda que envia pelos Correios entra', () => {
  const r = avaliarLoja({ nome: 'Jeans Surubim', bio: 'Fábrica própria • Enviamos para todo o Brasil pelos Correios • (81) 99876-5432', seguidores: 25000 });
  assert.equal(r.aprovada, true);
  assert.equal(r.uf, 'PE');
  assert.equal(r.volume, 'Alto');
});

test('quem envia por excursão fica de fora', () => {
  const r = avaliarLoja({ nome: 'Moda SCC', bio: 'Atacado • enviamos por excursão e para todo o Brasil', seguidores: 90000 });
  assert.equal(r.aprovada, false);
  assert.match(r.motivos[0], /excursão/);
});

test('PI e MA agora ficam de fora', () => {
  const r = avaliarLoja({ nome: 'Moda Teresina', bio: 'Fábrica, enviamos para todo o Brasil (86) 99999-1111', seguidores: 30000 });
  assert.equal(r.aprovada, false);
});

test('fora da região fica de fora', () => {
  const r = avaliarLoja({ nome: 'Loja SP', bio: 'Enviamos para todo o Brasil (11) 98888-7777', seguidores: 50000 });
  assert.equal(r.aprovada, false);
});

test('sem WhatsApp vai para "buscando"', () => {
  const r = avaliarLoja({ nome: 'Fulana Lingerie', bio: 'Fabricação própria, enviamos para todo o Brasil', uf: 'PB', seguidores: 8000 });
  assert.equal(r.aprovada, true);
  assert.equal(r.telefone, null);
});

test('não repete loja que já está no CRM', () => {
  const crm = { igs: new Set(['lojax']), tels: new Set(['87654321']) };
  assert.ok(ehRepetida({ instagram: '@LojaX' }, crm));
  assert.ok(ehRepetida({ telefone: '(81) 9 8765-4321' }, crm));
  assert.ok(!ehRepetida({ instagram: 'outra' }, crm));
});
