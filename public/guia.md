# MNEMOS · Guia de uso

Aplicação pessoal para a preparação de Milena em Psiquiatria. Next.js 16, React 19 e Supabase. Versão 1.1, preparada para hospedagem na Vercel.

**Publicação:** siga [guia de publicação](https://github.com/milenamagalhaesch/mnemos/blob/main/DEPLOY_VERCEL.md). O código precisa de um projeto Supabase configurado; o deploy não cria o banco nem a conta de acesso automaticamente.

Código público não torna os estudos públicos: banco e materiais exigem sessão e têm regras de acesso por conta.

## Comece aqui

1. Entre com o e-mail e a senha da conta criada no Supabase.
2. Em Configurações, confira as horas disponíveis, datas e metas. As horas iniciais são uma sugestão.
3. Em Banco de temas, adapte o catálogo à sua preparação. O catálogo começa sem resultados de estudo.
4. Em Cronograma, gere uma proposta. Confira o calendário anterior e o proposto antes de aprovar.
5. Em Registrar estudo, informe tema, data, questões, acertos e duração. Questões anuladas saem do denominador.
6. Consulte Estudar hoje e Revisão espaçada. Cada recomendação explica os dados e ajustes utilizados.

Período inicial: 01/02/2027 a 30/09/2027. Sábado livre; simulados preferencialmente aos domingos. Todas essas escolhas são editáveis.

## O que está implementado

- Dashboard e estatísticas alimentados exclusivamente pelos registros da conta, com filtros, gráficos e estados vazios.
- Catálogo de temas nas sete grandes áreas, hierarquia, subtemas, múltiplas especialidades para o mesmo histórico, anotações e arquivamento.
- Registro, edição, exclusão, validação e histórico das sessões; sessões sem questões não recebem percentual.
- Revisões adaptativas por tema, agrupamento de sessões no mesmo dia, limites para amostras pequenas, penalização por chutes, reincidência, disponibilidade, manutenção e proximidade da prova.
- Indicadores operacionais de domínio e risco, sem apresentá-los como medição direta da memória.
- Cronograma com intercalamento, margem para imprevistos, simulados e comparação antes da aprovação de replanejamento.
- Calendário mensal, semanal, diário e em lista, linha do tempo e período completo; arrastar atividades, eventos pessoais, recorrências semanais e exportação ICS.
- Banco de questões e tentativas individuais. Para tentativas identificadas, o aplicativo reconhece questões inéditas e repetidas. Registros agregados usam a classificação informada pela usuária.
- Simulados agregados por tema ou com questões individuais importadas. O total geral soma as sessões vinculadas; não soma os cabeçalhos dos simulados ou as tentativas novamente.
- Edição e exclusão de simulados com atualização conjunta dos resultados.
- Caderno de erros com recuperação ativa, reincidências, datas, conceitos, raciocínios e criação manual de flashcards.
- Flashcards com pergunta/resposta, lacunas e demais formatos; imagens, treinamento e histórico individual de quatro avaliações.
- Palácios da memória com imagens próprias, pontos interativos, associações, percursos e registro qualitativo da recuperação.
- Análise de incidências cadastradas com instituição, ano, fonte e denominador, sem inventar frequências.
- Assistente por regras que consulta registros, metas, incidências e capacidade da agenda.
- Importação com conferência de CSV e XLSX para temas, questões, sessões, incidências, flashcards e resultados individuais de simulados.
- Materiais anexados ao servidor, notificações internas, modo claro/escuro, cores e configurações pessoais.
- Exportação CSV e XLSX, impressão para PDF, backup JSON com anexos e restauração validada.
- Autenticação por e-mail e senha no Supabase, cookies HttpOnly, RLS por usuário, integridade referencial, transações, proteção de origem e conflitos entre abas.

## Revisão de temas

Regra inicial configurável: 0–39% → 1 dia; 40–49% → 2; 50–59% → 3; 60–69% → 5; 70–79% → 7; 80–89% → 15; 90–94% → 30; 95–100% → 45.

A partir do histórico, o resultado recente e o acumulado orientam a revisão. Amostras pequenas não levam à classificação de domínio consistente. Dias sem disponibilidade são protegidos. Uma revisão que não cabe até o fim do período recebe aviso de falta de capacidade.

O algoritmo de temas é uma adaptação operacional própria, identificada por versão. Não é o algoritmo da FluidMed nem uma regra universal de memória. Flashcards usam outro agendamento, individual, por multiplicadores.

A curva exibida é ilustrativa e não foi calibrada como modelo preditivo da memória humana. Os resultados observados permanecem disponíveis no gráfico de desempenho.

## Metas de questões

A meta inicial é 200 resoluções por macrotema, incluindo repetições. Subtemas do mesmo macrotema compartilham a visualização do progresso. Cada resolução pertence a um único tema e entra uma vez no total do macrotema.

Os números de questões inéditas/repetidas de uma sessão agregada são informados pela usuária; o aplicativo não consegue reconhecer a identidade de questões sem identificadores individuais. Esses campos podem ficar desconhecidos, sem atribuir unicidade artificial.

## Importação

Use o modelo vazio e o mapa de temas disponíveis no importador. Identificadores de tema evitam ambiguidade entre nomes iguais. CSV aceita vírgula ou ponto e vírgula; XLSX usa a primeira aba e a primeira linha como cabeçalhos. Limite de 500 linhas por importação.

Questões de um simulado individual precisam estar cadastradas com referência e tema. Confira o resultado importado antes de salvar a prova. Não registre novamente o mesmo simulado como sessão independente.

## Backup e restauração

Em Configurações → Baixar backup completo, baixe o JSON e guarde uma cópia. O arquivo contém registros, configurações, histórico de alterações e bytes dos anexos.

Limite por material: 10 MB. Backup integrado: até 25 MB de anexos. Acervos maiores podem ser exportados como registros JSON e materiais individuais. A exportação sem anexos é identificada e não é aceita como backup completo no restaurador.

A restauração apresenta um resumo e exige confirmação na interface. Substitui os registros da conta e remapeia identificadores e relações. Arquivos inválidos são rejeitados; mudanças no banco são transacionais. Mantenha um backup atual antes de restaurar.

## Limitações e recursos ainda pendentes

- Não há API de IA conectada: não são geradas explicações médicas, questões ou mnemônicos automaticamente.
- Extração e classificação automática de PDFs, OCR e análise semântica de provas não foram implementadas. PDFs são materiais anexados para conferência e classificação manual.
- FSRS não foi implementado; o agendamento dos cartões usa multiplicadores documentados.
- Não há notificações push, e-mail, tarefas de segundo plano ou sincronização bidirecional com calendários. Há alertas internos e exportação ICS.
- Planejamento usa carga diária em minutos, não reservas em horários específicos do relógio.
- A proposta distribui estudos iniciais e simulados e reserva capacidade para revisões conhecidas. A carga total de revisões futuras só pode ser refinada com os resultados reais; não há garantia antecipada de atingir todas as metas.
- Redução automática da meta ou de atividades importantes não é feita. Ajustes de metas são manuais, e o novo cronograma depende da aprovação da proposta.
- Incidência e desempenho não permitem calcular chance de aprovação sem notas de corte, critérios e concorrência verificáveis. O aplicativo não estima essa chance.
- As recomendações não incorporam conteúdo proprietário de cursos. Não foi possível verificar e reproduzir uma metodologia específica de Larissa Nóbrega; o módulo de loci usa a técnica geral, sem reproduzir o livro de Joshua Foer.
- Esta versão é um aplicativo pessoal com carga integral dos registros. Paginação e otimizações para grandes acervos seriam necessárias para uso institucional em larga escala.

## Fundamentação

A prática de recuperação e o espaçamento são princípios apoiados por pesquisas. O aplicativo separa esses princípios dos seus intervalos e pesos operacionais.

- Roediger & Karpicke, 2006: https://pubmed.ncbi.nlm.nih.gov/16507066/
- Cepeda e colaboradores, 2006: https://pubmed.ncbi.nlm.nih.gov/16719566/

## Tecnologia e execução

Next.js 16 (App Router e runtime Node.js), React 19, TypeScript, CSS responsivo, Lucide, Recharts e ExcelJS. Supabase fornece PostgreSQL, Auth e Storage privado. As gravações usam funções transacionais e conferem a revisão atual antes de modificar os dados. Os arquivos são enviados e baixados diretamente pelo Storage, com autorização temporária.

Use Node.js 24 e `npm ci`. Consulte [guia de publicação](https://github.com/milenamagalhaesch/mnemos/blob/main/DEPLOY_VERCEL.md) para configurar banco, login, variáveis e publicação. `.env.example` contém somente exemplos públicos; não coloque segredos no GitHub. O aplicativo exibe uma orientação de configuração quando faltam variáveis ou o banco não foi preparado.

Verificações: `npm test`, `npm run test:integration`, `npm run typecheck` e `npm run build`. A compilação não exige credenciais. Os testes locais executam o SQL no PostgreSQL via PGlite, com adaptadores isolados de Auth e Storage; a conferência com os serviços reais depende da configuração da conta.

A versão antiga de Sites/Cloudflare e seu histórico original estão preservados no bundle descrito em [HISTORY.md](https://github.com/milenamagalhaesch/mnemos/blob/main/HISTORY.md). As dependências e instruções antigas não são usadas na publicação da Vercel.
