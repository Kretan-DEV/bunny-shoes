# Bunny Shoes

Sistema de prospecção da J&T Express (C2C) do Matheus. Três partes:

| Pasta | O que faz |
|---|---|
| `motor/` | Motor que roda no seu PC. Conecta no WhatsApp Web, guarda a **fila de envios** e só manda o que você aprovar, no máximo 35 contatos novos por dia por número. |
| `painel/` | Tela de aprovação (PWA). Abre no PC e pode ser instalada no celular. |
| `buscador/` | Acha lojas no Google Maps e no Instagram pelo Apify, aplica as regras do cliente ideal e gera os candidatos para a E.D.I.T.H. |

## Como rodar no seu PC (Windows)

1. Instale o **Node.js LTS**: https://nodejs.org
2. Instale o **Git**: https://git-scm.com
3. Abra o terminal (PowerShell) na pasta do projeto e rode:
   ```
   npm install
   copy .env.exemplo .env
   ```
4. Abra o `.env` e preencha:
   - `APIFY_TOKEN`: em https://console.apify.com → Settings → API & Integrations
   - `CONTAS=8770` (ou `8770,2571` para os dois números)
5. Ligue o motor:
   ```
   npm.cmd run motor
   ```
   O painel abre sozinho no navegador (http://localhost:3535). Na primeira vez aparece o QR Code no painel e no terminal: no celular, WhatsApp → Aparelhos conectados → Conectar. Deixe a janela do terminal aberta enquanto usar.
6. (Mais tarde) Versão com janela própria (Electron): `npm i -D electron -w motor` e depois `npm.cmd run janela`. No celular (mesma rede Wi-Fi), acesse `http://IP-DO-PC:3535` e use "Adicionar à tela inicial".

## Buscar lojas

```
npm run buscar -- --cidade "Surubim" --uf PE --nichos "moda,jeans,confecção"
```
Gera `buscador/candidatos-surubim.json` com:
- `candidatos`: passam no filtro (envio para o Brasil/Correios, pacote leve, região PB/PE/PI/MA), com nota e motivo
- `fora`: cortados (excursão, produto pesado, fora da região)

Para não repetir lojas do CRM, passe a exportação: `--crm crm.json`.

**Custo no Apify (plano grátis tem US$ 5/mês):** Google Maps e Instagram cobram por resultado. Comece com `--maximo 20`.

## Regras que o código garante

- Nada sai sem aprovação (status `pendente` → você aprova → `aprovado` → sai).
- Limite diário de contatos novos por número (`LIMITE_DIARIO`, padrão 35). Respostas a quem já conversa não contam.
- Saudação (Bom dia/Boa tarde/Boa noite pela hora de SP) **só** para quem nunca conversou; se já existe conversa, não envia e avisa.
- Intervalo aleatório de 20 a 60 s entre envios.
- Mensagens recebidas aparecem no painel: o sistema **não responde sozinho**.

## Testes

```
npm test
```

## Aviso sobre o WhatsApp Web

O `whatsapp-web.js` não é oficial. O WhatsApp pode bloquear números que mandam muitas mensagens para quem não conhece. Por isso o limite e o intervalo existem: não aumente sem pensar.
