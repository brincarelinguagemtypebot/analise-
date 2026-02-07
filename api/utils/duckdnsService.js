// api/utils/duckdnsService.js
import fetch from 'node-fetch';

class DuckDNSService {
  constructor(domain, token) {
    this.domain = domain;
    this.token = token;
    this.baseUrl = 'https://www.duckdns.org/update';
    this.lastUpdate = null;
    this.updateAttempts = 0;
    this.maxRetries = 3;
    this.retryDelay = 5000; // 5 segundos
  }

  // Atualiza o DNS no DuckDNS
  async updateDNS(ipAddress = null) {
    try {
      // Se não for fornecido um IP, tenta detectar automaticamente
      if (!ipAddress) {
        ipAddress = await this.getExternalIP();
      }

      const url = `${this.baseUrl}?domains=${this.domain}&token=${this.token}&ip=${ipAddress}`;
      
      console.log(`Tentando atualizar DuckDNS: ${this.domain} para IP: ${ipAddress}`);
      
      const response = await fetch(url);
      const text = await response.text();
      
      if (text.trim() === 'OK') {
        this.lastUpdate = new Date().toISOString();
        this.updateAttempts = 0; // Resetar tentativas após sucesso
        console.log(`DuckDNS atualizado com sucesso: ${this.domain} -> ${ipAddress}`);
        return {
          success: true,
          domain: this.domain,
          ip: ipAddress,
          timestamp: this.lastUpdate,
          message: 'Atualização bem-sucedida'
        };
      } else {
        throw new Error(`Resposta inesperada do DuckDNS: ${text}`);
      }
    } catch (error) {
      console.error(`Erro ao atualizar DuckDNS: ${error.message}`);
      this.updateAttempts++;
      
      // Tentar novamente se não ultrapassou o número máximo de tentativas
      if (this.updateAttempts < this.maxRetries) {
        console.log(`Tentando novamente em ${this.retryDelay}ms... (Tentativa ${this.updateAttempts + 1}/${this.maxRetries})`);
        await this.delay(this.retryDelay);
        return this.updateDNS(ipAddress); // Tentar novamente
      } else {
        console.error(`Falha após ${this.maxRetries} tentativas`);
        return {
          success: false,
          error: error.message,
          attempts: this.updateAttempts
        };
      }
    }
  }

  // Detecta o IP externo atual
  async getExternalIP() {
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      return data.ip;
    } catch (error) {
      console.error('Erro ao obter IP externo:', error);
      throw new Error('Não foi possível detectar o IP externo');
    }
  }

  // Delay assíncrono
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Obter status do serviço
  getStatus() {
    return {
      domain: this.domain,
      lastUpdate: this.lastUpdate,
      updateAttempts: this.updateAttempts,
      maxRetries: this.maxRetries
    };
  }
}

// Circuit Breaker para proteger contra falhas repetidas
class CircuitBreaker {
  constructor(threshold = 5, timeout = 60000) {
    this.threshold = threshold;  // Número de falhas antes de abrir o circuito
    this.timeout = timeout;      // Tempo em ms para tentar resetar o circuito
    this.failureCount = 0;
    this.state = 'CLOSED';      // CLOSED, OPEN, HALF_OPEN
    this.nextAttempt = null;
  }

  async call(fn) {
    if (this.state === 'OPEN') {
      if (Date.now() >= this.nextAttempt) {
        this.state = 'HALF_OPEN';
      } else {
        throw new Error('Circuit breaker está ABERTO');
      }
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  onSuccess() {
    this.failureCount = 0;
    this.state = 'CLOSED';
  }

  onFailure() {
    this.failureCount++;
    if (this.failureCount >= this.threshold) {
      this.state = 'OPEN';
      this.nextAttempt = Date.now() + this.timeout;
    }
  }

  reset() {
    this.failureCount = 0;
    this.state = 'CLOSED';
    this.nextAttempt = null;
  }

  getStatus() {
    return {
      state: this.state,
      failureCount: this.failureCount,
      threshold: this.threshold,
      nextAttempt: this.nextAttempt
    };
  }
}

// Exportar instâncias
const duckdnsService = new DuckDNSService(
  process.env.DUCKDNS_DOMAIN || 'seu-dominio-aqui',
  process.env.DUCKDNS_TOKEN || 'seu-token-aqui'
);

const circuitBreaker = new CircuitBreaker(3, 30000); // 3 falhas, 30 segundos de timeout

export { duckdnsService, circuitBreaker };