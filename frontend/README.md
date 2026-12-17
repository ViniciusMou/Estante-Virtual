# Tracinha de Óculos — Frontend

Vitrine da loja, feita com **React** e **Vite**. Consome a API do projeto (pasta raiz).

## Como executar

```bash
npm install
npm run dev
```

O site abre em `http://localhost:5173`. A API precisa estar rodando em `http://127.0.0.1:3000`
(veja o README da raiz) e esse endereço do frontend precisa estar em `CORS_ORIGIN` da API
(o padrão da API já aceita `localhost:5173` e `127.0.0.1:5173`).

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento com recarga automática |
| `npm run build` | Gera a versão de produção em `dist/` |
| `npm run preview` | Serve a versão de produção localmente |
| `npm run lint` | Verifica o código com ESLint |
