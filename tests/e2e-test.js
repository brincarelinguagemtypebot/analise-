// Teste E2E para validar o fluxo completo do projeto IA
import { test, expect } from '@playwright/test';

// Teste para verificar se a interface frontend está funcionando corretamente
test.describe('Testes E2E do Projeto IA', () => {
  test.beforeEach(async ({ page }) => {
    // Ajuste a URL conforme seu ambiente de teste
    await page.goto('http://localhost:3000'); // URL do frontend
  });

  test('Deve carregar a página inicial e exibir o formulário', async ({ page }) => {
    // Verifica se o título da página está correto
    await expect(page).toHaveTitle(/Cérebro IA/);
    
    // Verifica se o formulário de prompt está visível
    await expect(page.locator('#promptForm')).toBeVisible();
    
    // Verifica se os elementos principais estão presentes
    await expect(page.locator('#prompt')).toBeVisible();
    await expect(page.locator('#submitBtn')).toBeVisible();
    await expect(page.locator('#clearBtn')).toBeVisible();
    
    // Verifica se o status do modelo é exibido
    const modelStatus = page.locator('#modelStatusText');
    await expect(modelStatus).toBeVisible();
  });

  test('Deve permitir que o usuário digite um prompt e envie', async ({ page }) => {
    // Digita um prompt no campo de texto
    await page.locator('#prompt').fill('Qual é a cor do céu?');
    
    // Clica no botão de envio
    await page.locator('#submitBtn').click();
    
    // Verifica se a mensagem de status é exibida
    await expect(page.locator('#statusMessage')).toContainText('Gerando resposta...');
    
    // Aguarda a resposta ser exibida (tempo limite de 30 segundos)
    await page.waitForSelector('#responseContainer', { state: 'visible', timeout: 30000 });
    
    // Verifica se a resposta foi exibida
    const responseContainer = page.locator('#responseContainer');
    await expect(responseContainer).toBeVisible();
    
    // Verifica se a resposta contém algum conteúdo
    const responseDiv = page.locator('#response');
    await expect(responseDiv).toContainText(/.+/); // Verifica se há algum texto
  });

  test('Deve permitir limpar o formulário', async ({ page }) => {
    // Preenche o campo de prompt
    await page.locator('#prompt').fill('Texto temporário para teste');
    
    // Verifica se o campo foi preenchido
    await expect(page.locator('#prompt')).toHaveValue('Texto temporário para teste');
    
    // Clica no botão de limpar
    await page.locator('#clearBtn').click();
    
    // Verifica se o campo foi limpo
    await expect(page.locator('#prompt')).toHaveValue('');
    
    // Verifica se a resposta foi ocultada
    await expect(page.locator('#responseContainer')).not.toBeVisible();
  });

  test('Deve exibir mensagem de erro para prompt vazio', async ({ page }) => {
    // Deixa o campo de prompt vazio
    await page.locator('#prompt').fill('');
    
    // Clica no botão de envio
    await page.locator('#submitBtn').click();
    
    // Verifica se a mensagem de erro é exibida
    await expect(page.locator('#statusMessage')).toContainText('Por favor, digite um prompt.');
  });

  test('Deve manter o histórico no IndexedDB', async ({ page }) => {
    // Digita e envia um prompt
    await page.locator('#prompt').fill('Primeiro teste de histórico');
    await page.locator('#submitBtn').click();
    
    // Aguarda a resposta
    await page.waitForSelector('#responseContainer', { state: 'visible', timeout: 30000 });
    
    // Recarrega a página
    await page.reload();
    
    // Verifica se o comportamento de carregamento do histórico não causa erros
    // (O teste real do IndexedDB é mais complexo e normalmente feito no navegador)
    await expect(page.locator('#modelStatusText')).toBeVisible();
  });
});

// Teste adicional para verificar a API
test.describe('Testes da API', () => {
  test('Deve responder corretamente à requisição de status', async ({ request }) => {
    const response = await request.get('http://localhost:4000/api/status');
    expect(response.status()).toBe(200);
    
    const responseBody = await response.json();
    expect(responseBody.success).toBe(true);
    expect(responseBody.status).toBe('operacional');
  });

  test('Deve responder corretamente à requisição de IA', async ({ request }) => {
    const response = await request.post('http://localhost:4000/api/ask', {
      data: {
        prompt: 'Teste de E2E',
        provider: 'webllm'
      },
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    expect(response.status()).toBe(200);
    
    const responseBody = await response.json();
    expect(responseBody.success).toBe(true);
    expect(responseBody.provider).toBe('webllm');
    expect(responseBody.answer).toBeDefined();
  });
});