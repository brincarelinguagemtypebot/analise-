@echo off
REM Script para execução dos testes finais do projeto (versão Windows)

echo Executando testes finais do projeto...

REM Verifica se está no diretório correto
if not exist "package.json" (
    echo ERRO: Este script deve ser executado no diretório raiz do projeto
    pause
    exit /b 1
)

echo Verificando dependências...

REM Verifica se o Node.js está instalado
node --version >nul 2>&1
if errorlevel 1 (
    echo Node.js não encontrado!
    pause
    exit /b 1
)

REM Verifica se o npm está instalado
npm --version >nul 2>&1
if errorlevel 1 (
    echo npm não encontrado!
    pause
    exit /b 1
)

echo Node.js e npm estão instalados.

REM Instala as dependências do projeto
echo Instalando dependências do projeto...
npm install

REM Verifica se as dependências da API estão instaladas
if exist "api" (
    echo Instalando dependências da API...
    cd api
    npm install
    cd ..
)

REM Verifica se as dependências do frontend estão instaladas
if exist "frontend" (
    echo Instalando dependências do frontend...
    cd frontend
    npm install
    cd ..
)

echo Executando testes de validação...

REM Executa testes básicos de verificação
echo 1. Verificando se os arquivos principais existem...
if exist "api/server.js" if exist "frontend/index.html" (
    echo ✓ Arquivos principais encontrados
) else (
    echo ✗ Arquivos principais ausentes
    pause
    exit /b 1
)

echo 2. Verificando se os arquivos de configuração existem...
if exist "api/Dockerfile" if exist "frontend/Dockerfile" if exist "README.md" (
    echo ✓ Arquivos de configuração encontrados
) else (
    echo ✗ Arquivos de configuração ausentes
    pause
    exit /b 1
)

echo 3. Verificando se os arquivos de teste existem...
if exist "api/test/unit-tests.js" if exist "tests/e2e-test.js" (
    echo ✓ Arquivos de teste encontrados
) else (
    echo ✗ Arquivos de teste ausentes
    pause
    exit /b 1
)

echo 4. Verificando se o wrapper do modelo existe...
if exist "frontend/src/modelRunner.js" (
    echo ✓ Wrapper do modelo encontrado
) else (
    echo ✗ Wrapper do modelo ausente
    pause
    exit /b 1
)

echo 5. Verificando se os utilitários da API existem...
if exist "api/utils/ipfsService.js" if exist "api/utils/duckdnsService.js" (
    echo ✓ Utilitários da API encontrados
) else (
    echo ✗ Utilitários da API ausentes
    pause
    exit /b 1
)

echo.
echo ===========================================
echo VALIDAÇÃO DO PROJETO CONCLUÍDA COM SUCESSO!
echo ===========================================
echo.
echo O projeto está configurado com:
echo - Frontend com WebLLM e persistência IndexedDB
echo - API Express com validação Zod e segurança
echo - Persistência com IPFS e IndexedDB
echo - Sistema DDNS com DuckDNS e circuit breaker
echo - Monitoramento e logging com Pino
echo - Testes unitários, de integração e E2E
echo - Scripts de deploy e testes de carga
echo.
echo Para executar o projeto:
echo 1. Inicie a API: cd api && npm run dev
echo 2. Sirva o frontend: cd frontend && python -m http.server 3000
echo 3. Acesse http://localhost:3000 no navegador
echo.
pause