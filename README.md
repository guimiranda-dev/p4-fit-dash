# P4 Fit • Administração

Etapas 1.1 a 1.4. Use Node 24 e pnpm 11. Execute `pnpm install` e `pnpm dev`. Valide com `pnpm typecheck` e `pnpm build`.

As páginas usam amostras independentes em lib/demo.ts, com data de referência de 23/12/2026. As seções fora da visão geral são prévias de navegação. A autenticação e o catálogo usam Firebase. Os resultados continuam simulados.

## [Configuração do Firebase](docs/firebase.md)

Usar Google no Firebase Authentication. Validar no servidor o token, o e-mail verificado e a autorização administrativa mantida no Firebase antes de liberar qualquer dado. Primeiro e-mail indicado para cadastro pelo responsável: guilhermemiranda.ti@gmail.com. Este documento não concede permissões. Nunca expor credenciais Admin no cliente.

## Interface

Logo e fontes locais do app. Fundo gray900, painéis gray800, ações orange500, títulos Fugaz One e texto Work Sans. Componentes em components/ui, configuração shadcn em components.json.
