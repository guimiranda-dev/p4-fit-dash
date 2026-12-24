# Revisão do app P4 Fit antes da fase 3

Escopo: código local de p4-fit, telas enviadas da Performance Week e consulta administrativa de leitura às regras publicadas. Não houve acesso anônimo, teste de escrita, consulta a dados individuais ou alteração de produção. Sem execução em Android ou iOS. Os caminhos abaixo são relativos a p4-fit/src. A configuração do banco é uma constatação. Os efeitos em aparelho são riscos deduzidos do código.

## P0 — Contenção e autorização

**Realtime Database**. A raiz publicada concede leitura e escrita sem condição. A concessão é herdada pelos caminhos de treinos, observações, catálogo e competição. Regras de filhos não revogam essa concessão. A verificação não determina se houve uso indevido nem confirma o estado de outras proteções, como App Check. O Firestore tem bloqueio geral para acesso direto de clientes. A chave web e a autenticação da dash não corrigem as regras do Realtime Database.

1. Tratar como incidente potencial. Preservar registros disponíveis e backup protegido, revisar uso e alterações inesperadas e avaliar a integridade dos dados. Priorizar a interrupção da exposição, inclusive com janela de manutenção se necessário.
2. Em config/firebase.ts:1–9 o Auth é nativo e o Database usa o SDK JS. Não encontrei autenticação correspondente no SDK JS. Validar em homologação com o mesmo SDK autenticado para ambos ou via servidor que valide o token. Testar Google e Apple. Não presumir compatibilidade da versão instalada.
3. Regras com negação por padrão, sem permissões globais. Cada aluno só pode ler e escrever os próprios caminhos por UID, com validação de formato. Catálogo somente para leitura autenticada. Não liberar as coleções completas para montar rankings. O Admin SDK da dash deve continuar validando permissões em cada ação.
4. Validar no emulador com duas contas fictícias. Sem sessão, acesso negado. A lê e grava seus próprios dados, não os de B. Nem A nem B alteram o catálogo, terceiros ou o placar final. Testar a versão antiga e a nova antes da publicação. Planejar atualização assistida ou obrigatória e comunicação caso a versão antiga perca acesso. Nunca usar a reabertura pública como rollback.

Referência: [herança de regras do Firebase](https://firebase.google.com/docs/database/security/core-syntax).

## P1 — Privacidade e integridade

- **Exclusão parcial** — components/Drawer/index.tsx:72–77 e services/deleteAccount.ts:4–10. A remoção de três caminhos ocorre antes da exclusão no Auth, que pode exigir [login recente](https://firebase.google.com/docs/auth/web/manage-users#re_authenticate_a_user). Ficam de fora exercícios ocultos, chaves legadas e dados identificáveis das novas edições. Reautenticar antes, coordenar limpeza idempotente no servidor, registrar falhas e testar retomada. Uma reautenticação cancelada não pode apagar treinos.
- **Migração repetida** — hooks/useFirebaseUser.ts:6–48. Cada instância observa a sessão e pode copiar dados antigos caso o UID esteja vazio. A conversão de pontos para hífens não é unívoca e uma origem antiga pode repor conteúdo apagado. Retirar essa cópia dos clientes, revisar vínculos conflitantes e migrar uma vez por UID, com registro de conclusão. Revisar também o fallback legado em dash-web/lib/admin.ts. Testar o caso em que o aluno apaga o último registro e volta ao app.
- **Cache** — app/_layout.tsx e features/*/hooks/useGet*Query*. O logout manual limpa o cache, mas as chaves pessoais não incluem UID. Usar cliente estável, UID nas consultas, cancelar leituras pendentes e limpar estado em toda troca de identidade. Testar troca A → B com rede lenta.
- **Dados em rotas** — app/(tabs)/conditioning/details.tsx:131 e hypertrophy/details.tsx:137 passam o registro completo na URL. As duas telas moreDetails fazem JSON.parse sem tratamento. Passar IDs, carregar dados da conta atual e tratar registro inexistente. Testar observações com caracteres especiais e navegação direta.
- **Performance Week** — features/performance-week/services/getAllProgressData.ts lê o progresso completo. hooks/useSaveProgressDataMutation.hook.ts usa e-mail quando falta nome. Separar visão administrativa e pública, usar apelido neutro e expor ao aluno apenas posição, nome de competição, avatar e pontos. MyResults.tsx:114–137 envia o vetor inteiro baseado no último retorno. Fazer atualização por meta, validar no servidor e reconciliar toques pendentes. Testar vários toques rápidos, duas sessões, falhas e reenvio.
- **Registros incorretos** — components/Slider/index.tsx:18–40 e formulários de ambas as modalidades. Botões ultrapassam limites e os formulários aceitam dados incompletos. Validar por protocolo, permitir carga decimal quando aplicável, entrada numérica e mensagens junto ao campo. Impedir que o tempo padrão 00:00 seja tratado como recorde.
- **Gráfico de condicionamento** — app/(tabs)/conditioning/details.tsx:27–56. A carga é invertida uma vez e o tempo duas. Ordenar registros completos por data antes de extrair séries, separar categorias e distinguir unidades. Testar três marcas distintas salvas fora de ordem e comparar com a ficha da dash.

## P2 — Experiência e interface

- Em ambas as abas de treino, a atualização manual usa dois segundos fixos. Vincular o indicador à requisição real, distinguir vazio, erro e carregamento. Preservar o formulário quando a gravação falhar. Em app/login/index.tsx, substituir o erro técnico bruto por orientação de recuperação.
- Na tela atual da competição, dias repetidos sem data e ícones sem texto dificultam a escolha. Aplicar o checklist aprovado, com data, metas por extenso, linha inteira tocável, estado de salvamento, desfazer e bloqueio de dias futuros. No ranking, destacar a própria posição e os pontos sem depender da cor.
- Adicionar nomes acessíveis e estado aos botões de ícone, testar ampliação de fonte, teclado, telas pequenas, VoiceOver e TalkBack. Conferir estados de competição indisponível, ativa, expirada e encerrada.

## Ordem de entrega

1. Contenção imediata, autenticação e testes das regras em homologação.
2. Integridade dos dados, migração, exclusão e isolamento de sessão.
3. Formulários e gráficos. Em paralelo ao desenho da fase 3, usar dados fictícios para revisar o checklist.
4. Integrar as novas edições pelo servidor. Não reutilizar a leitura geral nem a gravação do vetor antigo. Validar a jornada com duas contas e uma edição fictícia antes de publicar.
