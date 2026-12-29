# Politica de acessos: super admin, diretor e gerente

Data da mudanca: 2026-08-11

## Objetivo

Separar o acesso global da plataforma do acesso interno de cada organizacao.

- Super admin da plataforma: usuarios com `is_platform_admin: true`.
- Diretor: topo da propria organizacao, limitado ao seu `organization_id`.
- Gerente: gestao operacional da propria organizacao, sem permissao para plano, assinatura ou administracao global.

## Regra atual

### Super admin

O super admin deve ser marcado no usuario com:

```json
{
  "is_platform_admin": true
}
```

Esse acesso e usado no frontend para:

- dashboard `/admin`;
- todas as empresas;
- financeiro, pagamentos e vencimentos;
- cadastro e edicao de planos;

O `app_role: "admin"` nao deve ser usado para clientes. Ele fica reservado para os super admins reais e como compatibilidade com a RLS do Base44.

## Limitacao da RLS do Base44

Em 2026-08-11, o deploy do Base44 rejeitou `user_condition` com `is_platform_admin`.

A validacao informou que `user_condition` aceita apenas `role`, `email`, `id` ou campos `data.*`. Por isso, nas RLS dos arquivos `base44/entities/*.jsonc`, o acesso global precisa continuar usando:

```json
{
  "user_condition": {
    "role": "admin"
  }
}
```

Para evitar que clientes ganhem acesso global por engano, o bloqueio foi movido para:

- frontend: remove `admin` das opcoes selecionaveis;
- backend function `set-user-role`: nao permite conceder `admin`;
- backend function `deactivate-user`: protege diretores e admins;
- helpers de frontend: tratam acesso global como `is_platform_admin`.

Na pratica, voce e seu socio devem ter `is_platform_admin: true` e `app_role: "admin"`. Clientes devem usar `diretor`, `gerente`, `aprovador`, `executor` ou `visualizador`.

### Diretor

O diretor usa:

```json
{
  "app_role": "diretor",
  "organization_id": "..."
}
```

Ele pode gerenciar a arvore da propria organizacao:

- funcionarios;
- gerentes;
- aprovadores;
- executores;
- modelos;
- clientes;
- produtos;
- locais;
- execucoes;
- assinatura/plano da propria empresa.

O diretor nao deve ver dados de outra organizacao.

### Gerente

O gerente usa:

```json
{
  "app_role": "gerente",
  "organization_id": "..."
}
```

Ele pode gerenciar a operacao da propria organizacao, mas nao pode:

- criar diretor;
- criar admin;
- desativar diretor;
- acessar area global `/admin`;
- acessar assinaturas/pagamentos da empresa.

## Arquivos principais alterados

- `src/lib/roles.js`: regras centralizadas de permissao.
- `src/lib/checklist.js`: helpers antigos agora delegam para `roles.js`.
- `src/pages/Users.jsx`: remove `admin` das opcoes de perfil gerenciavel.
- `src/pages/UserRegistrations.jsx`: passa a usar a function `set-user-role` e remove selecao de `admin`.
- `base44/functions/set-user-role/entry.ts`: impede concessao de `admin` por fluxo normal e aplica hierarquia.
- `base44/functions/deactivate-user/entry.ts`: inclui diretor e bloqueia desativacao indevida.
- `base44/entities/*.jsonc`: mantem permissao global por `role: "admin"` por limitacao da RLS do Base44.
- `base44/entities/Subscription.jsonc`: leitura de assinatura fica restrita a diretor da propria organizacao ou super admin.
- `base44/entities/Organization.jsonc`: edicao da organizacao fica restrita a diretor da propria organizacao, criador ou super admin.
- `tests/roles.test.mjs`: teste automatizado das regras de papel.

## Observacao importante sobre Organization.read

`Organization.read` continua permitindo leitura da propria organizacao porque telas operacionais usam dados como `plan_id` para habilitar recursos do plano, por exemplo recorrencia e rastreamento.

Os dados financeiros detalhados ficam em `Subscription`, que foi restringida para diretor da propria organizacao ou super admin.

## Como validar

Rodar:

```bash
node --test tests/roles.test.mjs
npm.cmd run lint
npm.cmd run build
```

## Como voltar ao comportamento anterior

Se precisar reverter para a regra antiga:

1. As RLS de `base44/entities/*.jsonc` ja permanecem no formato compativel antigo:

```json
"role": "admin"
```

2. Em `src/lib/checklist.js`, voltar os helpers antigos:

```js
canApprove: ['admin', 'diretor', 'gerente', 'aprovador']
canManage: ['admin', 'diretor', 'gerente']
isAdmin: user.app_role === 'admin'
isDiretor: ['admin', 'diretor']
isGerente: ['admin', 'diretor', 'gerente']
```

3. Em `base44/functions/set-user-role/entry.ts`, voltar a permitir `isOrgAdmin = user.app_role === 'admin'`.

4. Em `base44/functions/deactivate-user/entry.ts`, voltar a permitir `isOrgAdmin = user.app_role === 'admin'`.

5. Em `src/pages/Users.jsx` e `src/pages/UserRegistrations.jsx`, recolocar `admin` como opcao de perfil se esse comportamento antigo for desejado.

6. Rodar novamente lint/build e, se for publicar no Base44, fazer deploy dos recursos alterados.
