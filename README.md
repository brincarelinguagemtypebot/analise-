# Projeto IA - Cérebro IA com WebLLM, API e DDNS

Este projeto implementa um sistema de IA com as seguintes características:

- Frontend com WebLLM para execução de modelo de linguagem no navegador
- API Express com validação de entrada e segurança
- Persistência com IPFS e IndexedDB
- Sistema DDNS com DuckDNS e circuit breaker
- Monitoramento e logging

## Arquitetura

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

## Tecnologias Utilizadas

- **Frontend**: HTML, CSS, JavaScript, WebLLM
- **API**: Node.js, Express, Zod (validação), Pino (logging)
- **Persistência**: IPFS, IndexedDB
- **Segurança**: Helmet, CORS, Rate Limiting
- **DDNS**: DuckDNS com circuit breaker

## Instalação e Execução Local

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

## Deploy

### Frontend no GitHub Pages

1. Faça o push do código para um repositório no GitHub
2. Acesse as configurações do repositório
3. Em "Pages", selecione a branch `main` e a pasta `/root` ou `/docs`
4. O site estará disponível em `https://seu-usuario.github.io/seu-repositorio`

### API no Vercel

1. Instale o CLI do Vercel: `npm i -g vercel`
2. Navegue até a pasta da API: `cd api`
3. Execute `vercel` e siga as instruções
4. O serviço estará disponível em uma URL do Vercel

### API no Render

1. Crie uma conta no Render
2. Crie um novo serviço Web Service
3. Conecte ao seu repositório GitHub
4. Defina o ambiente como Node.js
5. Defina o comando de início como `npm start`
6. Adicione as variáveis de ambiente necessárias

## Variáveis de Ambiente

### API

- `PORT`: Porta onde a API será executada (padrão: 4000)
- `NODE_ENV`: Ambiente (development/production)
- `LOG_LEVEL`: Nível de logging (info/debug/error)
- `ALLOWED_ORIGIN`: Origem permitida para CORS (padrão: http://localhost:3000)
- `INFURA_PROJECT_ID`: ID do projeto Infura para IPFS
- `INFURA_PROJECT_SECRET`: Secret do projeto Infura para IPFS
- `DUCKDNS_DOMAIN`: Domínio DuckDNS
- `DUCKDNS_TOKEN`: Token de autenticação DuckDNS

## Rotas da API

- `GET /` - Status do servidor
- `POST /api/ask` - Interagir com a IA
- `GET /api/status` - Status do modelo
- `GET /api/ddns/update` - Atualizar DNS DuckDNS
- `GET /api/ddns/status` - Status do DDNS

## Estrutura do Projeto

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
└── ...
```

## Contribuição

Sinta-se à vontade para abrir issues e pull requests para melhorar o projeto.