# Roteiro de estudo e desenvolvimento

A ideia é você aprender mexendo no próprio sistema. Cada etapa tem uma tarefa real.

## Etapa 1 · Rodar e entender (semana 1)
- [ ] Instalar Node, Git e VS Code; rodar `npm test` e ver os 13 testes passarem
- [ ] Ler `motor/src/fila.js` com calma: é o coração das regras (aprovação, limite, saudação)
- [ ] **Tarefa:** mudar o limite padrão para 15 só para o 8770 (número novo ainda aquecendo)

## Etapa 2 · Buscador (semana 2)
- [ ] Ler `buscador/src/filtro.js` e os testes em `buscador/test/`
- [ ] **Tarefa:** adicionar uma regra nova (ex.: cortar lojas que só vendem pela Shopee) e escrever o teste dela
- [ ] Rodar uma busca real em Surubim com `--maximo 20`

## Etapa 3 · Ligar ao Bunny Shoes (semana 3)
- [ ] Botão no Bunny Shoes "Mandar para a fila" que chama `POST http://localhost:3535/api/fila`
- [ ] Quando uma mensagem é enviada, o motor atualiza o status do lead no CRM

## Etapa 4 · Instalador (semana 4)
- [ ] Gerar o instalador `.exe` com `electron-builder`
- [ ] Ícone e nome "Bunny Shoes" no menu Iniciar

## Glossário rápido
- **Node.js**: roda JavaScript fora do navegador
- **npm**: instala bibliotecas
- **Electron**: transforma um site em programa de Windows
- **API**: endereços que um programa chama em outro (ex.: `/api/fila`)
- **Git**: guarda o histórico do código; **GitHub**: guarda na nuvem
- **commit**: uma "foto" do código com uma mensagem do que mudou
