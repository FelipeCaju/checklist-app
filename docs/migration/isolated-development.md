# Desenvolvimento isolado e decisões técnicas

## Situação atual

Esta cópia ainda depende do Base44. Não configure URLs, tokens ou contas de
produção. O build compila sem essas credenciais, mas os fluxos de dados e
autenticação não funcionam sem um backend. O modelo de configuração
`.env.example` contém apenas nomes de variáveis e não conecta serviços.

```sh
npm ci --ignore-scripts
npm run build
npm run lint
node --test tests/*.test.mjs
```

A fundação SQL em `supabase/migrations/202612280001_foundation.sql` é um
primeiro passo, não um banco completo nem pronto para produção. Ela cobre
organizações, perfis, modelos e execuções, com leitura isolada por empresa e
escritas de clientes bloqueadas até existirem operações autorizadas. Execute
`node --test tests/database-foundation.test.mjs` para testá-la em PostgreSQL
em memória, com Auth simulado. Ainda é obrigatório testá-la no Supabase real
isolado e completar o mapeamento e os demais modelos antes de usar com dados.
Uma segunda migração acrescenta cadastros e rotinas, com isolamento de leitura
e unicidade de execução por rotina e data. Os dados existentes podem conter
vínculos ausentes ou duplicados e devem ser analisados antes da importação;
essa restrição por si só não implementa o agendamento nem o envio de lembretes.
As migrações seguintes adicionam modelos iniciais de planos, assinaturas e
auditoria e registros privados de eventos Stripe e intenções de lembrete. Planos
ativos são legíveis para a seleção inicial; assinaturas são restritas ao diretor
da empresa e ao administrador da plataforma. Escritas permanecem bloqueadas para
clientes. Não existe webhook, envio, processamento transacional ou agendador
nessas migrações; as tabelas privadas são apenas preparação para implementá-los.
As operações `save_client` e `delete_client` autorizam diretor, gerente ou
administrador ativo, restringem a empresa e gravam auditoria na mesma transação.
O módulo `src/api/supabase/clients.js` é um adaptador injetável testado com
simulação: ele ainda não está conectado à interface ou ao Supabase. Antes de
usar com dados reais é necessário validar políticas e operações no Supabase
isolado, tratamento de erros e compatibilidade com o fluxo completo da tela.
Execute `npm run test:migration` para os testes isolados atuais.
As mesmas limitações se aplicam às operações `save_product` e `delete_product`
e ao adaptador `src/api/supabase/products.js`; eles ainda não substituem a tela
existente nem têm testes com um serviço Supabase completo.
`save_location` e `src/api/supabase/locations.js` preparam o cadastro de locais;
coordenadas e raio são validados no banco quando presentes. Locais legados sem
coordenadas continuam aceitos para permitir importação e ativação/inativação.
A exigência de confirmação no mapa, o autocomplete de endereço e a integração
com a interface ainda precisam ser implementados e testados de ponta a ponta.
`src/api/supabase/auth.js` prepara chamadas de cadastro, login, confirmação,
recuperação e provedores sociais com testes simulados. Ele ainda não está
conectado às telas ou ao Auth; sessões, callbacks, MFA e provedores precisam
ser testados com Supabase local e configurações de teste.

Executar `npm run dev` isoladamente não cria um backend independente. O plugin
Vite e várias rotas ainda são Base44. A CLI Supabase foi instalada neste projeto
e `supabase/config.jsonc` foi gerado sem vínculo remoto. Docker e Podman não
foram encontrados, impedindo iniciar a pilha. Não foi criado projeto hospedado.

Após instalar e iniciar Docker Desktop, execute `npx supabase start` nesta pasta.
A configuração ativa migrações, desativa seeds inexistentes e captura e-mails
localmente. `npx supabase status` mostra endereços e chaves locais: não inclua
chaves em arquivos versionados. Não use `supabase link`, `db push` ou comandos
remotos em produção sem autorização. `supabase db reset` apaga dados locais.

## Decisões e limites

- React permanece: o código existente e a interface responsiva podem ser
  reaproveitados; a camada de serviços precisa ser substituída.
- PostgreSQL/Supabase é a direção candidata: RLS e Storage podem atender ao
  isolamento, desde que políticas, operações privilegiadas, autenticação e
  recuperação sejam implementadas e testadas. Não confiar em perfil ou empresa
  fornecidos pelo cliente. O projeto deve ter ambiente de teste separado.
- Em 28/12/2026, a página oficial lista Free com 500 MB de banco, 1 GB de
  arquivos e 5 GB de saída; Pro a partir de US$25/mês, sujeito a uso e recursos
  adicionais. Projetos Free podem pausar por inatividade. MFA por telefone é
  um custo adicional no Pro; confirmar preços, impostos, limites e opções de
  MFA antes de decidir. Fontes: https://supabase.com/pricing e
  https://supabase.com/docs/guides/functions/pricing. Volume real de fotos,
  usuários, tráfego, backups, SMS e e-mail ainda impede uma estimativa confiável.
- Alternativa caso custos ou região não atendam: PostgreSQL gerenciado mais
  serviço de identidade, armazenamento e backend próprios; comparar custo
  operacional, segurança, backups e portabilidade antes da decisão final.
- Capacitor é viável para reaproveitar React, mas só será integrado após os
  fluxos web independentes estarem estáveis. Compilação e teste iOS exigem
  infraestrutura Apple adequada; testar câmera, localização, OAuth e links
  nativos nos dispositivos. https://capacitorjs.com/docs/getting-started/environment-setup

## Conferência de importação

`scripts/reconcile-migration.mjs` compara dois manifestos JSON fornecidos
explicitamente, sem acesso à rede e sem imprimir identificadores de fotos.
Exemplo de formato sintético, para cada lado:

```json
{"entities":{"Organization":1,"Execution":1},"photos":[]}
```

Cada foto, se houver, tem `id` estável de migração, `bytes` inteiro e `sha256`
hexadecimal de 64 caracteres. Execute:

```sh
node scripts/reconcile-migration.mjs caminho/origem.json caminho/destino.json
```

Códigos de saída: 0 corresponde, 1 divergências, 2 erro de entrada. Contagens e
hashes não provam integridade relacional, permissões, autenticação ou pagamento:
complemente com conferência de chaves, amostras, RLS e eventos Stripe. Guarde
manifestos reais fora do Git; não inclua URLs ou dados pessoais. Ainda é preciso
construir e validar os exportadores e importadores quando os formatos de origem
forem conhecidos. A ferramenta não lê nem escreve nenhum serviço.
Os dois manifestos devem relacionar explicitamente todas as entidades esperadas,
inclusive aquelas com contagem zero: a ferramenta compara os nomes presentes,
mas não consegue detectar uma entidade omitida dos dois lados.
