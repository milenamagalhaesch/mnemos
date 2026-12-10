# Publicar o MNEMOS na Vercel

O código está em [milenamagalhaesch/mnemos](https://github.com/milenamagalhaesch/mnemos). Esta versão usa **Next.js na Vercel** e **Supabase para banco, login e arquivos privados**. Você precisa fazer a configuração abaixo uma vez. A Vercel sozinha não substitui o banco e a autenticação da versão anterior.

## 1. Criar o projeto no Supabase

1. Entre em [supabase.com/dashboard](https://supabase.com/dashboard) e escolha **New project**.
2. Use o nome `mnemos`, defina uma senha forte para o banco e escolha uma região próxima à hospedagem. Guarde a senha com você; ela não será usada nas variáveis deste aplicativo.
3. Aguarde o projeto ficar pronto. Confira os limites e eventuais custos do plano escolhido antes de confirmar.
4. Na janela **Connect**, copie a **Project URL** e a chave **Publishable key**. A chave também aparece em **Project Settings → API Keys**. Em projetos antigos, a chave pública pode se chamar `anon`.

Se preferir gerenciar o serviço pela Vercel, você também pode adicionar a integração **Supabase** no Marketplace. Use o mesmo projeto nas etapas seguintes. Não é necessário criar dois bancos.

## 2. Preparar banco e armazenamento

1. Abra [supabase/migrations/001_mnemos.sql](supabase/migrations/001_mnemos.sql) no GitHub. Use **Raw** para copiar o arquivo inteiro, sem a formatação da página.
2. No painel do **seu projeto Supabase**, abra **SQL Editor → New query**.
3. Cole o conteúdo completo e clique em **Run**.
4. O resultado precisa indicar sucesso. O script cria as tabelas, as funções de gravação, as regras de acesso por conta e dois buckets **privados**: `mnemos-files` e `mnemos-backups`.

O script pode ser executado novamente sem apagar os estudos. Use um projeto novo ou dedicado ao MNEMOS, pois o script utiliza tabelas com nomes como `users`, `topics` e `sessions`.

## 3. Criar sua conta de acesso ao site

1. No Supabase, vá a **Authentication → Users → Add user → Create new user**.
2. Informe o e-mail e a senha que você quer usar para entrar no MNEMOS.
3. Marque **Auto Confirm User**, se essa opção aparecer. Assim o primeiro acesso não depende da chegada de um código ou de um convite por e-mail.
4. Em **Authentication → Sign In / Providers**, mantenha o acesso por **Email / Password** habilitado. Para uso pessoal, desative **Allow new users to sign up** nas configurações de autenticação; você continuará podendo criar suas contas pelo painel administrativo.

Este login é separado da sua conta do GitHub e da Vercel. O site oferece entrada e saída por e-mail e senha. Cadastro público, convite e redefinição automática de senha por e-mail não fazem parte desta versão. Se esquecer a senha, gerencie a conta em Authentication → Users no Supabase; não apague uma conta com estudos para substituí-la por outra.

## 4. Importar o GitHub na Vercel

1. Entre em [vercel.com/new](https://vercel.com/new) com sua conta.
2. Em **Import Git Repository**, selecione `milenamagalhaesch/mnemos`. Se ele não aparecer, autorize o aplicativo da Vercel a acessar esse repositório no GitHub.
3. Confira as opções:

| Campo | Valor |
| --- | --- |
| Branch | `main` |
| Framework Preset | **Next.js** |
| Root Directory | raiz do repositório (`./`) |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | padrão automático do Next.js; deixe o override desativado |
| Node.js Version | `24.x` |

Não use Vite, exportação estática, `dist` ou `out`. O MNEMOS tem rotas de servidor e precisa do runtime Node.js. O repositório já contém `vercel.json` com as configurações de compilação.

## 5. Adicionar as duas variáveis

Na seção **Environment Variables** da importação, adicione:

| Nome exato | Valor do seu projeto Supabase |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL, como `https://seu-projeto.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key, começando com `sb_publishable_` |

Use ambas em **Production** e, se quiser testar prévias com esse mesmo banco, também em **Preview**. Prévias usando essas variáveis acessarão seus dados reais; use outro projeto Supabase para testes isolados.

Para uma chave pública legada `anon`, use `NEXT_PUBLIC_SUPABASE_ANON_KEY` no lugar de `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. A URL e a chave precisam pertencer ao mesmo projeto.

**Nunca coloque `service_role`, `sb_secret_`, senha do banco ou tokens do GitHub em variáveis `NEXT_PUBLIC_` ou no repositório.** Esta aplicação funciona com a chave pública e com a sessão autenticada de cada pessoa. As políticas do banco e do armazenamento são obrigatórias.

Clique em **Deploy**. Se já tiver publicado sem as variáveis, adicione-as em **Project Settings → Environment Variables** e faça **Redeploy**. Salvar variáveis não atualiza uma publicação antiga.

## 6. Conferir o primeiro acesso

1. Abra o endereço `https://seu-projeto.vercel.app` fornecido pela Vercel.
2. Entre com o e-mail e a senha criados no passo 3.
3. O catálogo de temas aparecerá, sem histórico de desempenho inventado.
4. Registre um estudo, recarregue a página e confira se ele continua salvo.
5. Anexe um PDF ou imagem, abra o material, faça um backup em **Configurações** e confira o download.
6. Use **Sair da conta** e entre novamente para confirmar o acesso.

Em **Supabase → Authentication → URL Configuration**, ajuste **Site URL** para o endereço definitivo da Vercel. O login atual usa senha diretamente e não exige callback OAuth. Ao trocar para domínio próprio, atualize também esse endereço.

## Trazer dados da versão anterior

A publicação anterior permanece separada. Antes de migrar, entre nela e baixe **Configurações → Backup completo**. No novo MNEMOS, entre com sua nova conta, abra **Configurações → Restaurar backup**, selecione o JSON e confira o resumo antes de confirmar.

A restauração substitui o conteúdo da conta de destino e traz os anexos incluídos. Não transfira manualmente o banco antigo. Senhas e sessões antigas não são migradas.

## Se aparecer um erro

| Mensagem ou sintoma | O que conferir |
| --- | --- |
| Falta concluir a configuração | As duas variáveis e um novo deploy após salvá-las |
| Banco ainda não preparado | Execução completa do SQL no mesmo projeto da URL |
| Login recusado | Conta criada, e-mail confirmado e senha correta; provedor Email habilitado |
| Upload não concluído | Buckets privados criados pelo SQL, políticas aplicadas e conexão de internet |
| Arquivo excede o limite | Até 10 MB por material; backup completo com até 25 MB de anexos e JSON total de até 40 MB |
| Dados mudaram em outra aba | Atualize a página antes de tentar salvar novamente |
| Compilação falhou | Confira os Build Logs e os valores da tabela do passo 4 |

Os arquivos passam diretamente pelo armazenamento com autorização temporária, evitando o limite de corpo das funções da Vercel. Os links privados de download duram 60 segundos para materiais e 120 segundos para backups. Cópias temporárias de exportação e respostas grandes são removidas após 24 horas nas próximas operações da mesma categoria; os materiais originais são preservados.

## Desenvolvimento e verificação

Use Node.js 24. Instale com `npm ci`, copie `.env.example` para `.env.local` e preencha somente as duas variáveis públicas do seu projeto. Com o banco preparado, `npm run check:config` verifica os nomes e o formato sem imprimir os valores. `npm run dev` inicia o desenvolvimento; `npm run build` e `npm start` servem uma compilação de produção.

Verificações locais: `npm test` (regras de estudo), `npm run test:integration` (PostgreSQL isolado e rotas), `npm run typecheck` e `npm run build`. Os testes de integração não usam sua conta nem seu banco. Auth e Storage têm adaptadores de teste; o SQL e as transações são executados em PostgreSQL via PGlite. O login, os e-mails, o armazenamento e a rede do provedor real precisam ser conferidos no primeiro acesso após a configuração.

Referências oficiais: [Vercel: configuração de build](https://vercel.com/docs/builds/configure-a-build), [Supabase: chaves de API](https://supabase.com/docs/guides/api/api-keys), [Supabase: usuários](https://supabase.com/docs/guides/auth/users) e [Supabase: armazenamento privado](https://supabase.com/docs/guides/storage/security/access-control).
