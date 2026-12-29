# Visão, histórico e regras

## Ideia e objetivo

O 7list é um sistema de checklists usado por empresas para organizar modelos,
execuções, responsáveis, aprovações, evidências fotográficas e localização.
Possui cadastros de funcionários, clientes, produtos e locais, planos,
assinaturas, pagamentos e rotinas de lembrete.

A ideia desta cópia é construir e testar uma alternativa independente do
Base44, preservando o sistema já utilizado por clientes. Depois de estável e
aprovada, a alternativa poderá ser preparada para Android e iOS e, em etapa
posterior, para as lojas Google Play e Apple App Store.

## Fontes e limites

- **Projeto original local, somente leitura:**
  `C:\Users\Felipe\Documents\projetos-pessoais\checklist-pro`.
- **Esta cópia e única raiz autorizada para alterações:**
  `C:\Users\Felipe\Documents\projetos-pessoais\checklist-app`.
- **Aplicativo original no Base44:**
  https://app.base44.com/apps/6a709b3f74da82ca8b2d58ea/editor/preview.
- **Git remoto da origem, apenas referência:**
  https://github.com/FelipeCaju/checkpoint-pro.git. Não confundir com um futuro
  repositório independente desta cópia.

O proprietário autorizou consultar o Base44 para obter apenas os planos. Quatro
planos foram lidos e copiados, sem os IDs de origem e sem dados de clientes.
Essa autorização não autoriza operações de escrita nem uma extração ampla de
produção. Não modificar a pasta original, publicar no Base44, ou alterar dados,
usuários, assinaturas, cobranças, automações, credenciais ou configurações de
produção. Solicitar autorização explícita antes de qualquer alteração futura em
serviços de produção ou publicação de aplicativos.

O proprietário decidiu **não replicar dados de clientes do Base44 no momento**
e não quer clientes nem outros registros fictícios preenchendo a prévia visual.
A prévia começa vazia, exceto pelos planos copiados. Testes técnicos anteriores
usaram registros sintéticos efêmeros em memória para verificar segurança; isso
não significa que existam dados de clientes na prévia. Antes de persistir ou
exibir novos dados de exemplo, alinhar com essa preferência.

Não incluir senhas, chaves, exportações de clientes, fotos ou dados pessoais no
Git. O proprietário criou `FelipeCaju/checklista-app`, informou que tornou o
repositório privado e autorizou o primeiro envio desta cópia. A autorização não
se estende ao repositório original nem à publicação do aplicativo. Antes de
outros envios, verificar segredos e dados de clientes no conteúdo a publicar.

## Histórico confirmado

1. O código foi copiado para a nova pasta sem `.git`, dependências, builds,
   caches, logs, segredos, `.env.local` ou `base44/.app.jsonc`.
2. O original foi atualizado pelo proprietário até `95ef47a`; a cópia recebeu
   as mudanças, inclusive modelos MFA e dependências. A alteração local em
   `src/pages/superadmin/Dashboard.jsx` foi preservada nas duas pastas.
3. Foi inicializado Git local independente, sem remoto. Em uma conferência
   posterior, o original ainda apontava para `95ef47a` com a mesma alteração
   local. Não presumir que o original permanecerá assim: verificar novamente
   somente em leitura quando precisar compará-lo.
4. Foram criados diagnóstico, checklist, protótipos Supabase e testes locais.
5. Por preferência do proprietário, foi preparada uma prévia sem banco, com
   login de superadmin local, planos copiados e demais listas vazias. Ela é
   uma visualização temporária, não a aplicação migrada.

## Decisões de tecnologia

- **React, Vite e Tailwind:** reaproveitar a interface existente enquanto a
  camada de serviços é substituída.
- **PostgreSQL/Supabase:** direção inicial, ainda sujeita a validação de custo,
  segurança, região, backups, envio de e-mail, limites e necessidades reais.
  O Supabase combina PostgreSQL, autenticação, armazenamento e funções; não é
  a única opção. Um PostgreSQL gerenciado com backend próprio ou outra plataforma
  são alternativas a comparar se houver restrições importantes.
- **Capacitor:** direção inicial para reutilizar o React em Android/iOS após
  estabilizar a aplicação web. Não foi instalado nem configurado nesta cópia.
- **Offline, região, orçamento e retenção:** decisões ainda abertas.

Os números de preço registrados em outros documentos são uma fotografia
histórica, não uma cotação. Consulte fontes oficiais atualizadas e estime custos
com volume real antes de contratar qualquer serviço.
