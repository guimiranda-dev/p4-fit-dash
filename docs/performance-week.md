# Performance Week • Etapa 2.1

O [modelo](../lib/performance-week.ts) opera em memória sobre uma cópia de trabalho. Os [testes](../tests/performance-week.test.mjs) rodam com `node --test tests/performance-week.test.mjs` usando Node 24.

## Edições

Cada edição possui ID, nome, data inicial, data final, fuso, participantes e eventos de criação, início e fim com responsável e horário. As datas são dias locais inclusivos. Apenas rascunhos podem ser editados ou excluídos.

Exemplo com início previsto em 1º de dezembro, início manual no dia 2 e fim previsto no dia 7 em America/Sao_Paulo. É possível preencher de 2 a 7, até 30 pontos. Ao virar para o dia 8 as marcações ficam bloqueadas. A equipe deve encerrar manualmente para liberar a próxima edição. Encerrar antes bloqueia imediatamente, sem reabertura.

## Participação e pontuação

Abertura recebe todos os UIDs de alunos com login. O filtro de e-mail é exclusivo da listagem administrativa. Durante a competição, a primeira entrada de um novo aluno deve chamar a inclusão automática. Repetir a inclusão preserva os dados. A regra proposta permite ao recém-chegado preencher desde o início efetivo da edição.

Cada UID possui um mapa por data local (AAAA-MM-DD) com cinco indicadores. Um valor verdadeiro corresponde a um ponto. O total é derivado das marcações. Empates seguem a sequência 1º, 1º, 3º. A classificação inclui pessoas sem marcações.

## Fase 2 • Integração

A dashboard usa Firestore pelo Admin SDK e valida o administrador em cada ação. A coleção performanceWeekEditions contém os metadados e os UIDs iniciais de cada edição. O documento performanceWeekControl/current mantém activeId. A abertura usa uma transação sobre os dois documentos.

- Cada documento em performanceWeekEditions/{id}/progress/{uid} contém days, um mapa de datas locais no formato YYYY-MM-DD. Os cinco campos booleanos de cada data são exercise, noFries, noSoda, noSweets e water2L.
- Durante a edição, o ranking combina a lista inicial, as contas com login registradas até o último dia contabilizado e os documentos de progresso. A classificação aberta é atualizada a cada 30 segundos enquanto a página está visível. Metas cumpridas é o total de pontos dividido por cinco vezes os dias contabilizados vezes o número de participantes.
- Encerrar grava a posição, nome, e-mail, foto, pontuação, totais e calendário em results/{uid} dentro da edição, na mesma transação que libera o controle. As telas históricas leem esse resultado. Incluir os dados pessoais desses documentos na rotina de exclusão de conta na fase 3.
- O histórico começa com as novas edições. Não migrar p4-fit/performance-week do Realtime Database sem identificar o calendário original.

## Contrato para a fase 3

A versão publicada do app continua no formato anterior. Ao integrar o app, autenticar o aluno e validar no servidor cada escrita com a edição ativa e o relógio do servidor, na mesma transação da marcação. Não disponibilizar o ranking administrativo com e-mails ao app. Entregar uma projeção limitada a nome de exibição, foto, posição e pontos. Manter as coleções administrativas bloqueadas para clientes diretos.

## Testes

Com o emulador Firestore local na porta 8787, execute `FIRESTORE_EMULATOR_HOST=127.0.0.1:8787 node --test tests/edition-store.test.mjs`. O teste usa exclusivamente o projeto demo-p4-fit. Para revisar o ranking simulado, abra /previa#performance-week/1 no servidor de desenvolvimento.

## API do aplicativo

GET /api/mobile/performance-week/ranking usa Authorization com Bearer e o ID token do Firebase Auth. O servidor valida o token, revogação e provedor Google ou Apple antes da leitura. O aluno não precisa de conta administrativa. A resposta é uma lista de objetos com name, points e position. Não incluir tokens em logs.

Sem parâmetros a rota atende à tela antiga com registros por UID do Realtime Database. Com ?editionId=<ID do documento> usa o ranking da edição no Firestore, inclusive o resultado congelado. Rascunhos não são públicos. Códigos de erro 400 para ID inválido, 401 para sessão ausente ou inválida, 403 para provedor sem acesso, 404 para edição indisponível e 503 para falha de leitura.

Publicar a dashboard em ambiente Node com HTTPS e credenciais do Firebase Admin antes da distribuição do app. Definir EXPO_PUBLIC_DASH_API_URL no ambiente Expo com a origem HTTPS da dashboard. O ranking de condicionamento permanece como prévia até a fase 5.
