#!/bin/bash
# Script para executar testes de carga

echo "Iniciando testes de carga..."

# Verifica se o artillery está instalado
if ! command -v artillery &> /dev/null; then
    echo "Artillery não encontrado. Instalando..."
    npm install -g artillery
fi

echo "Executando teste de carga..."
artillery run ./test/load-test.yaml --output ./test/results.json

echo "Teste de carga concluído. Resultados salvos em ./test/results.json"

# Gerar relatório HTML
if command -v artillery &> /dev/null; then
    artillery report ./test/results.json --output ./test/report.html
    echo "Relatório HTML gerado em ./test/report.html"
fi

echo "Testes de carga finalizados!"