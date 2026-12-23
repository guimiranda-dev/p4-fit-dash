# Liberar acesso ao painel P4 Fit

O painel usa o projeto p4-fit, a configuração pública web já presente no app e o banco Firestore (default) exclusivamente para permissões. O catálogo vem de exercises no Realtime Database. Não é preciso migrar o app.

1. No [Authentication](https://console.firebase.google.com/project/p4-fit/authentication/providers), habilite Google e escolha o e-mail de suporte. Em Settings → Authorized domains, confira localhost, 127.0.0.1 e o domínio da publicação, sem porta ou protocolo. Se a chave web tiver restrições de origem, permita as URLs usadas pela dash sem retirar as do app.
2. No [Firestore](https://console.firebase.google.com/project/p4-fit/firestore), se necessário crie o banco (default) no modo nativo e de produção. Escolha a região com cuidado. A lista administrativa deve ficar inacessível para clientes. Em um banco novo com acesso negado por padrão mantenha essa configuração. Em um banco existente, confirme que nenhuma regra ampla permite leitura ou gravação nessa coleção. Regras permissivas sobrepostas prevalecem. Não substitua regras existentes sem revisar o impacto.
3. Em Dados crie a coleção dashboardAdmins. Use como ID do documento guilhermemiranda.ti@gmail.com, em minúsculas. Adicione o campo enabled do tipo boolean com valor true. Repita para outros e-mails. Para remover acesso mude para false ou apague o documento. A verificação é refeita em cada carregamento protegido no servidor. Uma aba já aberta pode manter dados exibidos até a próxima requisição.
4. Na máquina de desenvolvimento, configure as credenciais do servidor. O Firebase Auth não aceita o cliente OAuth padrão do gcloud. No [Google Cloud](https://console.cloud.google.com/apis/credentials?project=p4-fit), crie um ID de cliente OAuth do tipo Aplicativo para computador e baixe o JSON fora do repositório. Substitua o caminho abaixo pelo arquivo baixado e entre com uma conta que tenha as permissões necessárias. Esse cliente serve para o servidor local, separado do login Google do navegador. Consulte a [documentação do Admin SDK](https://firebase.google.com/docs/admin/setup#testing_with_gcloud_end_user_credentials).

```sh
gcloud auth application-default login --client-id-file="/caminho/cliente-desktop.json"
gcloud auth application-default set-quota-project p4-fit
```

A conta do servidor precisa de acesso ao Firebase Authentication para verificar usuários e emitir cookies, leitura do Firestore e leitura do Realtime Database. O comando de quota exige serviceusage.services.use. Se usar uma conta de serviço em vez de ADC de usuário, prefira uma identidade gerenciada no ambiente publicado. Nunca compartilhe arquivos de chave no chat ou no repositório. Reinicie o servidor depois de alterar as credenciais. Credenciais do servidor e permissão para entrar no painel são independentes.

5. Execute pnpm dev e abra http://localhost:3000. Confira login com o e-mail liberado, Sair, recusa de outro e-mail e remoção de acesso ao recarregar. Use HTTPS em produção. Preserve o host e o protocolo originais no proxy para validar a origem das requisições. A sessão dura até oito horas.

A rota /previa existe apenas em desenvolvimento, com exemplos locais e sem consulta ao Firebase. Para executar dashboard.spec.ts use pnpm dev -H 127.0.0.1 -p 3042 e pnpm exec playwright test dashboard.spec.ts.

## Configuração da chave web

Em um novo clone, copie `.env.example` para `.env.local` e preencha `NEXT_PUBLIC_FIREBASE_API_KEY` com a chave do aplicativo web em Configurações do projeto → Seus aplicativos. Reinicie o servidor. Em hospedagem, defina a variável antes do build e gere uma nova versão quando ela mudar.

Essa variável chega ao navegador. Use apenas a chave pública do cliente Firebase. Nunca coloque credenciais administrativas em variáveis NEXT_PUBLIC_*. Revise as restrições de API no Google Cloud e preserve os serviços necessários ao app publicado. Teste uma chave substituta antes de revogar qualquer chave compartilhada.
