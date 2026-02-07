// api/utils/ipfsService.js
import { create } from 'ipfs-http-client';

// Configuração do cliente IPFS
const projectId = process.env.INFURA_PROJECT_ID;
const projectSecret = process.env.INFURA_PROJECT_SECRET;
const auth = 'Basic ' + Buffer.from(projectId + ':' + projectSecret).toString('base64');

const ipfsClient = create({
  host: 'ipfs.infura.io',
  port: 5001,
  protocol: 'https',
  headers: {
    authorization: auth,
  },
});

class IPFSService {
  constructor() {
    this.client = ipfsClient;
  }

  // Adiciona dados ao IPFS
  async addToIPFS(data) {
    try {
      // Converter dados para string se necessário
      const dataString = typeof data === 'string' ? data : JSON.stringify(data);
      
      // Adicionar ao IPFS
      const result = await this.client.add(dataString);
      
      return {
        success: true,
        cid: result.cid.toString(),
        path: result.path,
        size: result.size
      };
    } catch (error) {
      console.error('Erro ao adicionar ao IPFS:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Recupera dados do IPFS usando CID
  async getFromIPFS(cid) {
    try {
      const chunks = [];
      for await (const chunk of this.client.cat(cid)) {
        chunks.push(chunk);
      }
      
      const data = Buffer.concat(chunks).toString();
      return {
        success: true,
        data: data,
        cid: cid
      };
    } catch (error) {
      console.error('Erro ao recuperar do IPFS:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Adiciona objeto de interação da IA ao IPFS
  async addInteractionToIPFS(interaction) {
    try {
      // Adiciona metadados úteis
      const interactionWithMetadata = {
        ...interaction,
        timestamp: new Date().toISOString(),
        source: 'ia-brain-project',
        version: '1.0'
      };

      return await this.addToIPFS(interactionWithMetadata);
    } catch (error) {
      console.error('Erro ao adicionar interação ao IPFS:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

export default new IPFSService();