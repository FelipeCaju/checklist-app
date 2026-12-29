# Pipeline de fotos das execucoes

Este documento registra o comportamento de anexos de imagem na tela `/executar/:id`.

## Motivacao

Em 2026-08-28, um cliente encontrou dois itens presos indefinidamente em `Enviando...`. O fluxo antigo enviava o arquivo original diretamente para `Core.UploadFile` e nao tratava rejeicao, timeout, formato, tamanho ou concorrencia de atualizacoes.

## Limites e estrategia

A documentacao da Base44 informa que uploads de imagem no app publicado aceitam PNG, JPG/JPEG e WEBP, com limite individual de 50 MB:

- https://docs.base44.com/Building-your-app/Using-media

O app usa limites internos mais conservadores para funcionar melhor em celulares e redes moveis:

- alvo maximo: 8 MB por foto processada;
- maior dimensao: 2560 pixels;
- timeout do upload: 90 segundos;
- formatos finais: JPEG para fotos opacas e WEBP para imagens com possivel transparencia.

Arquivos JPEG, PNG ou WEBP validos, menores que 8 MB, sao mantidos sem recompressao quando nao excedem 2560 px. Os demais sao redimensionados e codificados com a maior qualidade encontrada abaixo do alvo. Se ainda ficarem grandes, as dimensoes sao reduzidas progressivamente.

## Deteccao e conversao

O app le a assinatura binaria do arquivo. Extensao e `Content-Type` declarados nao sao suficientes para classificar uma imagem.

Formatos reconhecidos:

- JPEG;
- PNG;
- WEBP;
- GIF;
- BMP;
- TIFF;
- AVIF;
- SVG;
- HEIC/HEIF.

HEIC/HEIF e convertido no navegador com `heic2any`, carregado somente quando necessario. Outros formatos reconhecidos sao decodificados pelo navegador e convertidos para JPEG ou WEBP. Uma imagem reconhecida mas corrompida recebe mensagem diferente de um arquivo que nao e imagem.

Se um navegador antigo nao conseguir codificar WEBP e produzir PNG como fallback, o app usa o tipo real retornado pelo navegador. Isso evita declarar um MIME diferente dos bytes enviados.

## Falhas tratadas

- arquivo que nao e imagem;
- imagem corrompida ou incompleta;
- falha de conversao no aparelho;
- impossibilidade de atingir o tamanho seguro;
- sessao expirada ou permissao negada;
- recusa HTTP 413;
- conexao lenta ou interrompida;
- timeout;
- resposta sem `file_url`;
- falha ao persistir a URL na entidade `Execution`;
- uploads simultaneos sobrescrevendo itens;
- finalizacao enquanto ainda ha fotos em processamento ou envio.

O seletor e liberado novamente em qualquer falha e o usuario pode tentar outra vez.

## Arquivos principais

- `src/lib/uploads.js`: deteccao, conversao, redimensionamento, compressao, timeout e mensagens.
- `src/components/run/ItemCard.jsx`: estado visual e chamada do pipeline.
- `src/pages/RunExecution.jsx`: fila de persistencia e bloqueio da finalizacao durante uploads.
- `tests/uploads.test.mjs`: assinaturas, dimensoes, timeout e mensagens.

## Verificacao manual recomendada

Testar em Android e iPhone, preferencialmente no dominio publicado, com:

1. foto JPEG pequena;
2. foto de camera com alta resolucao;
3. PNG com transparencia;
4. WEBP;
5. HEIC/HEIF;
6. arquivo de texto renomeado para `.jpg`;
7. rede lenta ou interrompida durante o envio;
8. duas fotos enviadas em itens diferentes antes de finalizar.
