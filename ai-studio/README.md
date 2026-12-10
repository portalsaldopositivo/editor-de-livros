# Estúdio IA — aplicação independente

Esta pasta contém uma aplicação web autónoma para revisão, tradução e criação de ilustrações.

## Ferramentas
- Revisor IA: revisão ortográfica, gramatical e de clareza.
- Tradutor IA: tradução para vários idiomas.
- Image Studio: geração e descarregamento de ilustrações.

## Serviço de IA
A interface utiliza o Worker já existente:
https://editor-ia-api.portalsaldopositivo.workers.dev/

O serviço usa o binding AI da Cloudflare. Não são necessárias chaves de fornecedores externos no navegador.

## Publicação na Cloudflare
Criar um Worker independente com o nome `estudio-ia-livros`, ligado a este repositório e com:
- Root directory: `ai-studio`
- Build command: vazio
- Deploy command: `npx wrangler deploy`
- Configuração: `wrangler.jsonc`

Depois de publicar, associar um subdomínio próprio ao novo Worker.

## Limites
- Texto por pedido: até 12.000 caracteres.
- Descrição de imagem: até 2.048 caracteres.
- A aplicação não altera automaticamente ficheiros do Editor de Livros; permite copiar texto ou descarregar imagens para utilização posterior.
