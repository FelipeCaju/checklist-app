# Como preparar um app Base44 para desenvolver localmente

Este arquivo registra o que foi necessario fazer no projeto `checklist-pro` para conseguir desenvolver e testar um app Base44 a partir de um checkout local.

Use como roteiro para outros projetos Base44 parecidos.

## 1. Confirmar que o projeto e Base44

Um projeto Base44 normalmente tem:

- `base44/config.jsonc`
- `src/api/base44Client.js`
- `vite.config.js` usando `@base44/vite-plugin`
- `README.md` com instrucoes Base44

Comando util:

```powershell
Test-Path base44\config.jsonc
```

Se retornar `True`, trate como projeto Base44 existente.

## 2. Sincronizar com GitHub antes de mexer

Atualize o remoto e confira o estado:

```powershell
git fetch origin --prune
git status --short --branch
git log origin/main -5 --format="%h %H%n%an%n%ad%n%s%n" --date=iso-local
```

Se a branch local estiver atrasada e nao houver mudancas suas, atualize:

```powershell
git pull --ff-only origin main
```

No `checklist-pro`, a branch local estava 9 commits atras de `origin/main`.

## 3. Instalar dependencias do app

```powershell
npm.cmd install
```

No Windows, prefira `npm.cmd` e `npx.cmd` em vez de `npm`/`npx`, porque o PowerShell pode bloquear scripts `.ps1`.

## 4. Instalar a CLI Base44 localmente

A CLI Base44 deve ficar no projeto como dependencia de desenvolvimento:

```powershell
npm.cmd install --save-dev base44
```

Verifique:

```powershell
npx.cmd base44 --version
```

No `checklist-pro`, foi instalado `base44@0.1.8`.

## 5. Fazer login na Base44 CLI

Antes de comandos Base44 autenticados:

```powershell
$env:BASE44_DISABLE_TELEMETRY="1"
$env:BASE44_API_URL="https://app.base44.com"
npx.cmd base44 login
```

O codigo de verificacao aparece no terminal, nao no email.

A CLI deve mostrar algo como:

```text
Verification code: XXXX-XXXX
Please confirm this code at: https://app.base44.com/login/device
```

Abra manualmente:

```text
https://app.base44.com/login/device
```

Digite o codigo mostrado no terminal.

Depois confirme:

```powershell
$env:BASE44_DISABLE_TELEMETRY="1"
$env:BASE44_API_URL="https://app.base44.com"
npx.cmd base44 whoami
```

No `checklist-pro`, o login confirmado foi `felipecaju172@gmail.com`.

## 6. Linkar o checkout local ao app correto

O projeto precisa de `base44/.app.jsonc`. Esse arquivo e local e deve ficar ignorado no Git.

Fluxo ideal:

```powershell
npx.cmd base44 link
```

Escolha o app existente na lista. Nao use `--create`, pois isso cria outro app.

Se voce ja tem o app id pela URL:

```text
https://app.base44.com/apps/APP_ID/editor/preview
```

o `APP_ID` e o trecho apos `/apps/`.

No `checklist-pro`:

```text
APP_ID=6a709b3f74da82ca8b2d58ea
```

Quando a CLI nao conseguir linkar por lista, e possivel criar manualmente:

```jsonc
// Base44 App Configuration
// This file links your local project to your Base44 app.
// Do not commit this file to version control.
{
  "id": "APP_ID"
}
```

Salvar em:

```text
base44/.app.jsonc
```

## 7. Garantir arquivos locais no .gitignore

Adicione ao `.gitignore`:

```gitignore
base44/.app.jsonc
.env
.env.*
node_modules
dist

# Local Codex/Base44 agent tooling
.agents/
skills-lock.json
```

No `checklist-pro`, `.agents/` e `skills-lock.json` foram criados ao instalar skills Base44 para o agente, mas nao fazem parte do runtime do app.

## 8. Entender os dois modos de desenvolvimento

Existem dois modos diferentes. A escolha importa.

### Modo A: `base44 dev`

Comando:

```powershell
$env:BASE44_DISABLE_TELEMETRY="1"
$env:BASE44_API_URL="https://app.base44.com"
npx.cmd base44 dev --port 3010
```

O que ele faz:

- sobe um backend Base44 local;
- sobe o frontend se `base44/config.jsonc` tiver `site.serveCommand`;
- injeta variaveis no frontend;
- e util para testar entidades/funcoes locais.

Ponto importante:

O backend local pode nao ter os dados reais do app publicado. No `checklist-pro`, isso fez o usuario cair em `/onboarding`, porque o backend local nao tinha os planos e o vinculo real de organizacao.

### Modo B: frontend local usando backend publicado

Use este modo quando quiser testar com dados reais do app publicado.

Crie `.env.local`:

```env
VITE_BASE44_APP_ID=APP_ID
VITE_BASE44_APP_BASE_URL=https://seu-app.base44.app
```

No `checklist-pro`:

```env
VITE_BASE44_APP_ID=6a709b3f74da82ca8b2d58ea
VITE_BASE44_APP_BASE_URL=https://meticulous-field-check-pro.base44.app
```

Depois rode apenas o frontend:

```powershell
npm.cmd run dev -- --host localhost --port 5173
```

Abra:

```text
http://localhost:5173
```

Se a sessao antiga estiver apontando para outro ambiente, limpe:

```text
http://localhost:5173?clear_access_token=true
```

## 9. Descobrir URL publicada do app

Se estiver autenticado na CLI, a API do Base44 pode retornar a URL publicada:

```powershell
$auth = Get-Content "$env:USERPROFILE\.base44\auth\auth.json" | ConvertFrom-Json
$headers = @{ Authorization = "Bearer $($auth.accessToken)" }
Invoke-RestMethod -Uri "https://app.base44.com/api/apps/platform/APP_ID/published-url" -Headers $headers -Method Get
```

No `checklist-pro`, retornou:

```text
https://meticulous-field-check-pro.base44.app
```

## 10. Verificacoes basicas

Build:

```powershell
npm.cmd run build
```

Lint:

```powershell
npm.cmd run lint
```

Servidor local:

```powershell
Invoke-WebRequest -Uri http://localhost:5173 -UseBasicParsing
```

Proxy para backend publicado:

```powershell
Invoke-WebRequest -Uri http://localhost:5173/api/apps/public/prod/public-settings/by-id/APP_ID -Headers @{ 'X-App-Id'='APP_ID' } -UseBasicParsing
```

Resposta esperada:

```json
{"id":"APP_ID","public_settings":"public_without_login"}
```

## 11. Problemas encontrados e solucoes

### `npx` bloqueado pelo PowerShell

Erro comum:

```text
npx.ps1 nao pode ser carregado porque a execucao de scripts foi desabilitada
```

Use:

```powershell
npx.cmd ...
npm.cmd ...
```

### Login abriu 404

URL errada:

```text
/api/apps/auth/login
```

URL correta:

```text
https://app.base44.com/login/device
```

### `auth.base44.com` nao resolve

Neste ambiente, `auth.base44.com` nao resolveu DNS. A CLI atual usa:

```text
https://app.base44.com/oauth/device/code
```

E retorna:

```text
https://app.base44.com/login/device
```

### `base44 dev` abre, mas app cai no onboarding

Causa provavel:

- voce esta usando backend local vazio;
- o usuario local nao tem `organization_id`;
- entidades como `Plan` podem estar vazias.

Solucao para testar dados reais:

- usar `.env.local` com `VITE_BASE44_APP_BASE_URL`;
- rodar `npm.cmd run dev`;
- nao usar `base44 dev` para esse teste.

### Porta 3010 retorna 404

Isso e esperado. A porta passada para `base44 dev --port 3010` e do backend/proxy. A interface normalmente roda no Vite, por exemplo:

```text
http://localhost:5173
```

## 12. Valores especificos do checklist-pro

Repositorio:

```text
https://github.com/FelipeCaju/checkpoint-pro.git
```

App Base44:

```text
CheckPoint Pro
```

App ID:

```text
6a709b3f74da82ca8b2d58ea
```

URL publicada:

```text
https://meticulous-field-check-pro.base44.app
```

Frontend local recomendado para testar com dados reais:

```text
http://localhost:5173
```

Ultimo commit Base44 verificado:

```text
eccac192a30d5cb0091996e18a7ef579ddda3d0f
2026-08-07 16:41:58 -0300
base44-builder[bot]
```

