import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import pino from 'pino';
import ipfsService from './utils/ipfsService.js';

// Configuração do logger
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV === 'development' ? {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname'
    }
  } : undefined
});

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware para parsing de JSON
app.use(express.json({ limit: '10mb' }));

// Middleware de logging para todas as requisições
app.use((req, res, next) => {
  const start = Date.now();
  logger.info(`${req.method} ${req.path}`, { ip: req.ip });
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info(`${res.statusCode} ${req.path} - ${duration}ms`, { 
      method: req.method,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });
  });
  
  next();
});

// Helmet para segurança
app.use(helmet());

// CORS - permitir apenas origens específicas
app.use(cors({
  origin: process.env.ALLOWED_ORIGIN || 'http://localhost:3000',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // limite de 100 requisições por janela
  message: {
    success: false,
    error: 'Limite de requisições excedido. Tente novamente mais tarde.'
  },
  skipSuccessfulRequests: false,
  skipFailedRequests: false
});
app.use('/api/', limiter);

// Schema de validação com Zod
const askSchema = z.object({
  prompt: z.string()
    .min(1, 'Prompt é obrigatório')
    .max(2000, 'Prompt deve ter no máximo 2000 caracteres'),
  provider: z.enum(['webllm', 'vllm', 'openai']).optional().default('webllm'),
  options: z.object({}).passthrough().optional().default({})
});

// Middleware de validação
function validate(schema) {
  return (req, res, next) => {
    try {
      const validatedData = schema.parse(req.body);
      req.validatedData = validatedData;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: 'Dados inválidos',
          details: error.errors.map(e => ({
            field: e.path.join('.'),
            message: e.message
          }))
        });
      }
      next(error);
    }
  };
}

// Rota principal de teste
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'API do Cérebro IA está funcionando!',
    timestamp: new Date().toISOString()
  });
});

// Função para simular a integração com diferentes provedores de IA
async function getAIResponse(prompt, provider) {
  // Em uma implementação real, este seria o ponto onde você integraria
  // com o WebLLM (cliente), vLLM (servidor) ou OpenAI (API)
  
  // Para demonstração, vamos simular uma resposta realista
  // dependendo do provedor
  
  if (provider === 'webllm') {
    // Simula uma resposta do WebLLM (cliente)
    // Na implementação real, isso seria feito no frontend
    return {
      action: "respond",
      content: `Simulação de resposta do WebLLM para: "${prompt.substring(0, 30)}..."`,
      processing_time: "cliente-side"
    };
  } else if (provider === 'vllm') {
    // Simula uma chamada para o vLLM (servidor)
    // Na implementação real, faria uma chamada HTTP para o servidor vLLM
    return {
      action: "respond",
      content: `Simulação de resposta do vLLM para: "${prompt.substring(0, 30)}..."`,
      processing_time: "servidor-side"
    };
  } else if (provider === 'openai') {
    // Simula uma chamada para a API da OpenAI
    // Na implementação real, usaria a biblioteca openai
    return {
      action: "respond",
      content: `Simulação de resposta da OpenAI para: "${prompt.substring(0, 30)}..."`,
      processing_time: "cloud"
    };
  } else {
    // Padrão para webllm
    return {
      action: "respond",
      content: `Simulação de resposta padrão para: "${prompt.substring(0, 30)}..."`,
      processing_time: "cliente-side"
    };
  }
}

// Rota para interação com a IA
app.post('/api/ask', validate(askSchema), async (req, res) => {
  try {
    const { prompt, provider, options } = req.validatedData;
    
    // Obter resposta da IA simulada
    const aiResponse = await getAIResponse(prompt, provider);
    
    // Criar objeto de interação para persistência
    const interaction = {
      prompt: prompt,
      response: aiResponse,
      provider: provider,
      timestamp: new Date().toISOString()
    };
    
    // Armazenar no IPFS (assíncrono, não bloqueia a resposta)
    // Em produção, talvez queira lidar com erros de persistência
    ipfsService.addInteractionToIPFS(interaction)
      .then(result => {
        if (result.success) {
          console.log(`Interação armazenada no IPFS com CID: ${result.cid}`);
        } else {
          console.error('Falha ao armazenar no IPFS:', result.error);
        }
      })
      .catch(err => {
        console.error('Erro ao tentar armazenar no IPFS:', err);
      });
    
    res.json({
      success: true,
      provider: provider,
      answer: aiResponse,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Erro na rota /api/ask:', error);
    res.status(500).json({
      success: false,
      error: 'Erro interno do servidor',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Importar serviços de DuckDNS
import { duckdnsService, circuitBreaker } from './utils/duckdnsService.js';

// Rota para obter informações sobre o status do modelo
app.get('/api/status', (req, res) => {
  res.json({
    success: true,
    status: 'operacional',
    providers: ['webllm', 'vllm', 'openai'],
    timestamp: new Date().toISOString()
  });
});

// Rota para atualizar o DNS DuckDNS
app.get('/api/ddns/update', async (req, res) => {
  try {
    // Usar circuit breaker para proteger contra falhas repetidas
    const result = await circuitBreaker.call(async () => {
      return await duckdnsService.updateDNS();
    });

    res.json({
      success: result.success,
      message: result.message,
      data: {
        domain: result.domain,
        ip: result.ip,
        timestamp: result.timestamp
      }
    });
  } catch (error) {
    console.error('Erro na atualização do DDNS:', error);
    res.status(500).json({
      success: false,
      error: 'Falha ao atualizar DDNS',
      details: error.message
    });
  }
});

// Rota para obter status do DDNS
app.get('/api/ddns/status', (req, res) => {
  res.json({
    success: true,
    data: {
      ddns: duckdnsService.getStatus(),
      circuitBreaker: circuitBreaker.getStatus()
    }
  });
});

// Middleware de tratamento de erros
app.use((error, req, res, next) => {
  console.error('Erro não tratado:', error);
  res.status(500).json({
    success: false,
    error: 'Erro interno do servidor',
    details: process.env.NODE_ENV === 'development' ? error.message : undefined
  });
});

// Middleware para rotas não encontradas
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Rota não encontrada'
  });
});

app.listen(PORT, () => {
  console.log(`Servidor da API rodando na porta ${PORT}`);
  console.log(`Ambiente: ${process.env.NODE_ENV || 'development'}`);
});

export default app;