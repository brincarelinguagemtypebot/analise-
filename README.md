# Projeto IA - Cérebro IA com WebLLM, API e DDNS

Este projeto implementa um sistema de IA com as seguintes características:

- Frontend com WebLLM para execução de modelo de linguagem no navegador
- API Express com validação de entrada e segurança
- Persistência com IPFS e IndexedDB
- Sistema DDNS com DuckDNS e circuit breaker
- Monitoramento e logging

## 🚀 Demonstração Online

O projeto está implantado e disponível nos seguintes endereços:
- **Frontend**: https://seu-usuario.github.io/projeto-ia (substitua com seu nome de usuário do GitHub)
- **API**: https://projeto-ia-api.vercel.app (ou seu domínio do Vercel/Render)

## 🏗️ Arquitetura

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Frontend      │────│      API         │────│    Serviços     │
│   (GitHub       │    │   (Vercel/      │    │    Externos     │
│   Pages)        │    │   Render)        │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
       │                        │                       │
       │                        │                       │
       └────────────────────────┼───────────────────────┘
                                │
                       ┌──────────────────┐
                       │   Banco de Dados │
                       │   e Persistência │
                       │   (IPFS, IndexedDB) │
                       └──────────────────┘
```

## 🛠️ Tecnologias Utilizadas

- **Frontend**: HTML, CSS, JavaScript, WebLLM
- **API**: Node.js, Express, Zod (validação), Pino (logging)
- **Persistência**: IPFS, IndexedDB
- **Segurança**: Helmet, CORS, Rate Limiting
- **DDNS**: DuckDNS com circuit breaker

## 📦 Instalação e Execução Local

### Frontend

O frontend é uma aplicação estática que pode ser servida por qualquer servidor web:

```bash
cd frontend
python -m http.server 3000
```

### API

```bash
cd api
npm install
npm run dev
```

A API estará disponível em `http://localhost:4000`

## ☁️ Deploy em Produção

### 1. Preparar o Repositório

1. Crie um repositório no GitHub chamado `projeto-ia`
2. Adicione o código local ao repositório remoto:

```bash
git remote add origin https://github.com/seu-usuario/projeto-ia.git
git branch -M main
git push -u origin main
```

### 2. Deploy da API no Vercel

1. Acesse [vercel.com](https://vercel.com) e crie uma conta
2. Instale o CLI do Vercel: `npm i -g vercel`
3. Navegue até a pasta da API: `cd api`
4. Execute `vercel` e siga as instruções:
   - Escolha seu projeto ou crie um novo
   - Defina o framework como "Other Serverless Frameworks" ou deixe em branco
   - Defina o diretório de saída (output dir) como `.`
   - Adicione as variáveis de ambiente:
     - `INFURA_PROJECT_ID`
     - `INFURA_PROJECT_SECRET`
     - `DUCKDNS_DOMAIN`
     - `DUCKDNS_TOKEN`

5. O Vercel fornecerá uma URL como `https://projeto-ia-api.vercel.app`

### 3. Deploy do Frontend no GitHub Pages

1. No seu repositório GitHub, vá para `Settings` > `Pages`
2. Em "Source", selecione "Deploy from a branch"
3. Escolha a branch `main` e a pasta `/root` ou `/docs`
4. Clique em "Save"
5. O site estará disponível em `https://seu-usuario.github.io/projeto-ia`

### 4. Configurar Variáveis de Ambiente

#### Para a API (no Vercel/Render):

- `PORT`: Porta onde a API será executada (padrão: 4000)
- `NODE_ENV`: Ambiente (development/production)
- `LOG_LEVEL`: Nível de logging (info/debug/error)
- `ALLOWED_ORIGIN`: Origem permitida para CORS (ex: `https://seu-usuario.github.io`)
- `INFURA_PROJECT_ID`: ID do projeto Infura para IPFS
- `INFURA_PROJECT_SECRET`: Secret do projeto Infura para IPFS
- `DUCKDNS_DOMAIN`: Domínio DuckDNS
- `DUCKDNS_TOKEN`: Token de autenticação DuckDNS

#### Para o Frontend (atualizar URLs):

No arquivo `frontend/src/modelRunner.js`, atualize a URL do fallback:
```javascript
fallbackUrl: "https://projeto-ia-api.vercel.app/api/ask", // substitua pela URL da sua API
```

### 5. Rotas da API

- `GET /` - Status do servidor
- `POST /api/ask` - Interagir com a IA
- `GET /api/status` - Status do modelo
- `GET /api/ddns/update` - Atualizar DNS DuckDNS
- `GET /api/ddns/status` - Status do DDNS

## 🧪 Testes

O projeto inclui testes unitários, de integração e E2E:

```bash
# Na pasta api
npm test

# Para testes E2E com Playwright
npx playwright test
```

## 📁 Estrutura do Projeto

```
projeto-ia/
├── frontend/
│   ├── index.html
│   ├── src/
│   │   └── modelRunner.js
│   └── ...
├── api/
│   ├── server.js
│   ├── utils/
│   │   ├── ipfsService.js
│   │   └── duckdnsService.js
│   ├── Dockerfile
│   └── ...
├── tests/
│   └── e2e-test.js
└── ...
```

## 🤝 Contribuição

Sinta-se à vontade para abrir issues e pull requests para melhorar o projeto.

## 📄 Licença

MIT