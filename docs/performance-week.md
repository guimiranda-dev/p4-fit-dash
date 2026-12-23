# Performance Week • Etapa 2.1

O [modelo](../lib/performance-week.ts) opera em memória sobre uma cópia de trabalho. Os [testes](../tests/performance-week.test.mjs) rodam com `node --test tests/performance-week.test.mjs` usando Node 24.

## Edições

Cada edição possui ID, nome, data inicial, data final, fuso, participantes e eventos de criação, início e fim com responsável e horário. As datas são dias locais inclusivos. Apenas rascunhos podem ser editados ou excluídos.

Exemplo com início previsto em 1º de dezembro, início manual no dia 2 e fim previsto no dia 7 em America/Sao_Paulo. É possível preencher de 2 a 7, até 30 pontos. Ao virar para o dia 8 as marcações ficam bloqueadas. A equipe deve encerrar manualmente para liberar a próxima edição. Encerrar antes bloqueia imediatamente, sem reabertura.

## Participação e pontuação

Abertura recebe todos os UIDs de alunos com login. O filtro de e-mail é exclusivo da listagem administrativa. Durante a competição, a primeira entrada de um novo aluno deve chamar a inclusão automática. Repetir a inclusão preserva os dados. A regra proposta permite ao recém-chegado preencher desde o início efetivo da edição.

Cada UID possui um mapa por data local (AAAA-MM-DD) com cinco indicadores. Um valor verdadeiro corresponde a um ponto. O total é derivado das marcações. Empates seguem a sequência 1º, 1º, 3º. A classificação inclui pessoas sem marcações.

## Integração prevista

Manter os dados antigos em p4-fit/performance-week. Para novas edições, separar controle da edição ativa, metadados por ID e progresso por edição e UID. O servidor deve validar a identidade, obter o relógio e aplicar as regras de alteração. A interface não fornece horário confiável nem escolhe o UID do aluno autenticado.

Na persistência, usar transação para disputar a abertura e impedir alterações após o encerramento. Testar duas aberturas concorrentes e marcação simultânea ao encerramento contra o emulador. Os testes atuais cobrem operações sequenciais. Nenhuma gravação ou migração foi executada nesta etapa.
