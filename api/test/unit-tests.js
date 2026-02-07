// Testes unitários e de integração para a API
import { describe, it, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../server.js'; // Importa a aplicação Express

describe('Testes da API', () => {
  let server;

  beforeAll((done) => {
    server = app.listen(0, done); // Escuta em porta aleatória
  });

  afterAll((done) => {
    server.close(done);
  });

  describe('GET /', () => {
    it('Deve retornar status 200 e mensagem de sucesso', async () => {
      const response = await request(app)
        .get('/')
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('API do Cérebro IA está funcionando!');
    });
  });

  describe('POST /api/ask', () => {
    it('Deve retornar erro 400 para requisição sem prompt', async () => {
      const response = await request(app)
        .post('/api/ask')
        .send({})
        .expect(400);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Dados inválidos');
    });

    it('Deve retornar erro 400 para prompt vazio', async () => {
      const response = await request(app)
        .post('/api/ask')
        .send({ prompt: '' })
        .expect(400);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Dados inválidos');
    });

    it('Deve retornar erro 400 para prompt muito longo', async () => {
      const longPrompt = 'a'.repeat(2001); // Mais de 2000 caracteres
      const response = await request(app)
        .post('/api/ask')
        .send({ prompt: longPrompt })
        .expect(400);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Dados inválidos');
    });

    it('Deve retornar sucesso para requisição válida', async () => {
      const response = await request(app)
        .post('/api/ask')
        .send({ 
          prompt: 'Qual é a cor do céu?',
          provider: 'webllm'
        })
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.provider).toBe('webllm');
      expect(response.body.answer).toBeDefined();
    });

    it('Deve retornar sucesso com provider padrão quando não especificado', async () => {
      const response = await request(app)
        .post('/api/ask')
        .send({ 
          prompt: 'Qual é a capital da França?'
        })
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.provider).toBe('webllm'); // Valor padrão
      expect(response.body.answer).toBeDefined();
    });
  });

  describe('GET /api/status', () => {
    it('Deve retornar status 200 e informações do status', async () => {
      const response = await request(app)
        .get('/api/status')
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.status).toBe('operacional');
      expect(Array.isArray(response.body.providers)).toBe(true);
    });
  });

  describe('GET /api/ddns/status', () => {
    it('Deve retornar status 200 e informações do DDNS', async () => {
      const response = await request(app)
        .get('/api/ddns/status')
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.ddns).toBeDefined();
      expect(response.body.data.circuitBreaker).toBeDefined();
    });
  });
});