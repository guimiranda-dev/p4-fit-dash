# P4 Fit • Administração

Etapas 1.1 a 1.4. Use Node 24 e pnpm 11. Execute `pnpm install` e `pnpm dev`. Valide com `pnpm typecheck` e `pnpm build`.

As páginas usam amostras independentes em lib/demo.ts, com data de referência de 23/12/2026. As seções fora da visão geral são prévias de navegação. A autenticação e o catálogo usam Firebase. Os resultados continuam simulados.

## [Configuração do Firebase](docs/firebase.md)

Usar Google no Firebase Authentication. Validar no servidor o token, o e-mail verificado e a autorização administrativa mantida no Firebase antes de liberar qualquer dado. Primeiro e-mail indicado para cadastro pelo responsável: guilhermemiranda.ti@gmail.com. Este documento não concede permissões. Nunca expor credenciais Admin no cliente.

## Interface

Logo e fontes locais do app. Fundo gray900, painéis gray800, ações orange500, títulos Fugaz One e texto Work Sans. Componentes em components/ui, configuração shadcn em components.json.

### Firebase Admin no servidor

A dash usa Application Default Credentials (ADC) quando a variável de ambiente
`FIREBASE_ADMIN_SERVICE_ACCOUNT` está vazia. Em uma hospedagem sem ADC, configure
essa variável somente no servidor com o JSON completo de uma conta de serviço
do projeto `p4-fit`. Na Vercel, use o ambiente Production e marque o valor como
sensível. Preserve os escapes de quebra de linha do JSON. Mantenha as credenciais
fora do Git, do Expo e de variáveis públicas.

A conta usada pelo ranking precisa consultar usuários no Firebase Authentication
e ler os dados do Realtime Database e do Firestore. A dash também usa o Firestore
para as alterações de edições. Verifique as permissões da identidade usada pelo
servidor. Não abra as regras do banco para resolver falhas do backend.

Publique o build atualizado após configurar as credenciais. Teste
`GET /api/mobile/performance-week/ranking` sem sessão (401) e na aba Ranking do
app com uma sessão Google ou Apple válida (200). Uma falha de infraestrutura
na validação retorna 503. Confira os logs do servidor sem copiar tokens,
credenciais ou o conteúdo dos registros de alunos.
--
