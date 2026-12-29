# Estado técnico e caminhos

## Dois modos diferentes

**Prévia visual sem banco:** iniciada com `npm run dev:local-test`; acessa apenas
`127.0.0.1:5174`. Possui login local de superadmin e guarda alterações de planos
no armazenamento local do navegador. As demais entidades começam vazias e suas
operações de escrita estão indisponíveis. A implementação bloqueia chamadas
`fetch`/`XMLHttpRequest` e restringe recursos externos por política da página.
Não é uma implementação de autenticação segura, não é publicável e não prova
independência funcional do Base44. Ver [instruções da prévia](../TESTE-LOCAL.md).

**Aplicação herdada:** as telas e fluxos originais ainda referenciam o SDK,
funções, autenticação e integrações Base44. O build passar sem variáveis Base44
não significa que os fluxos funcionarão. Evitar `base44 dev`, publicação e
configuração de endpoints de produção nesta cópia sem autorização.

## Onde encontrar cada parte

| Caminho | Função |
| --- | --- |
| `src/App.jsx`, `src/pages/`, `src/components/` | Rotas, telas e componentes originais React. |
| `src/local-test/` | Implementação específica da prévia sem banco: entrada, login, sessão e armazenamento local de planos. |
| `src/data/base44-planos.json` | Cópia dos quatro planos autorizados: Starter, Professional, Enterprise e Premium. Não contém clientes. |
| `src/api/base44Client.js`, `src/api/publicAuthClient.js` | Acesso Base44 ainda usado no modo original. |
| `src/api/supabase/` | Adaptadores iniciais de auth, clientes, produtos e locais. Não conectados à interface. |
| `base44/entities/` | Esquemas dos 12 modelos originais, preservados como referência. |
| `base44/functions/` | Dez funções originais preservadas para análise e substituição. |
| `base44/workflows/` | Workflow original de lembretes a cada cinco minutos. |
| `supabase/config.jsonc`, `supabase/migrations/` | Configuração local e oito migrações iniciais; não aplicadas nem validadas em Supabase completo nesta etapa. |
| `scripts/reconcile-migration.mjs` | Comparador local de manifestos de contagem e hashes. Não é exportador/importador. |
| `tests/` | Testes existentes e testes de migração com PostgreSQL em memória e serviços simulados. |

## O que existe da alternativa Supabase

As migrações criam uma base inicial para organizações, perfis, modelos,
execuções, cadastros, rotinas, planos, assinaturas e auditoria. Há políticas de
leitura, restrições de empresa, exclusividade de execução por rotina/data e
registros privados iniciais para eventos Stripe e intenção de lembretes.
Operações iniciais de escrita para clientes e produtos, e gravação de locais,
verificam permissões e registram auditoria.

Essas partes foram testadas em PostgreSQL em memória com autenticação simulada.
**Não estão prontas para produção:** há campos e relacionamentos incompletos,
operações pendentes e nenhuma validação ponta a ponta em Supabase Auth, Storage
ou serviços reais. Unicidade no banco não garante por si só entrega única de
lembretes nem processamento correto de pagamentos. A CLI Supabase foi instalada
e uma configuração local criada, mas Docker/Podman não foram encontrados na
última tentativa de iniciar a pilha.

## Dependências e riscos identificados

- Os 12 modelos incluem `Organization`, `User`, `ChecklistTemplate`,
  `Execution`, `ExecutionRoutine`, `Funcionario`, `Cliente`, `Produto`,
  `Location`, `Plan`, `Subscription` e `AuditLog`.
- As URLs das fotos estão incorporadas aos itens das execuções; exportação,
  disponibilidade e volume das mídias ainda não foram confirmados.
- Há autenticação por senha/código e provedores sociais; os arquivos MFA novos
  foram copiados, mas sua ligação e configuração efetiva não foram confirmadas.
  A possibilidade de migrar senhas e identidades permanece desconhecida.
- As rotinas e lembretes precisam de troca controlada de responsabilidade;
  Stripe exige validação de assinatura, idempotência e reconciliação de eventos.
- Localização usa recursos do navegador; os mapas usam serviços externos, cujos
  limites e condições ainda devem ser avaliados.
- Não foi confirmado funcionamento offline. Permissões nativas, OAuth,
  deep links e comportamento em Android/iOS ainda não foram validados.

## Git e arquivos sensíveis

O repositório remoto autorizado para esta cópia é
`https://github.com/FelipeCaju/checklista-app`. Verifique `git status` e
`git remote -v` para conhecer o estado atual. Não presumir que a ausência de resultados em uma busca
simples garanta ausência de segredos. Antes de qualquer commit e principalmente
antes de publicar, revisar o conteúdo, ignorados, histórico e dados sensíveis.
`.env.example` contém somente nomes e placeholders; nunca copiar `.env.local`
da origem nem imprimir credenciais.
