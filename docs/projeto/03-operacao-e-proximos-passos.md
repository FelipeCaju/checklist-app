# Operação, testes e próximos passos

## Abrir a prévia local

No terminal aberto na raiz desta cópia:

```powershell
npm install
npm run dev:local-test
```

Abrir http://127.0.0.1:5174/ com o acesso de teste descrito em
[TESTE-LOCAL.md](../TESTE-LOCAL.md). O menu do superadmin tem o link para
visualizar as telas operacionais. Planos ficam no navegador; as demais listas
não têm clientes reais ou fictícios pré-carregados. A prévia não executa as
operações de produção. Não use essa sessão ou suas credenciais como segurança.

Se a porta estiver ocupada, o comando falhará em vez de usar outra porta.
Confira o processo antes de encerrá-lo. Limpar os dados do site remove planos
alterados localmente e restaura a cópia inicial na próxima inicialização.

## Verificações disponíveis

```powershell
npm run test:migration
npm run lint
npm run build
```

Na última execução relatada, os 13 testes de migração, lint e build passaram.
O teste anterior da suíte completa de `tests/mobile-menu.test.mjs` falhou por
esperar uma classe CSS ausente: investigar o comportamento antes de alterá-lo.
Os testes em memória não substituem testes reais do Supabase ou dispositivos.
O build padrão continua emitindo aviso de falta de configuração Base44, pois o
modo original ainda depende desse serviço.

Para testar o backend Supabase local, será necessário instalar/iniciar Docker
Desktop ou Podman. Após confirmar que o ambiente é local e isolado, seguir
[isolated-development.md](../migration/isolated-development.md). A CLI já está
instalada no projeto. Não executar `supabase db reset` sem considerar que ele
apaga dados locais; não executar comandos de link, push ou deploy em produção
sem autorização. Não copiar dados de clientes para esse ambiente neste momento.

## Trabalho restante

1. Confirmar a arquitetura, a região, o orçamento, retenção e a necessidade de
   offline. Validar custos com base em volume de uso, fotos e backups.
2. Completar esquema e integridade dos modelos; validar RLS contra o Supabase
   isolado, inclusive perfis, isolamento entre empresas e ações privilegiadas.
3. Conectar autenticação real de teste e todas as telas aos serviços novos;
   implementar cadastro, recuperação, provedores sociais e MFA conforme o
   comportamento aprovado. Antes de alterar login, ler
   [login-troubleshooting.md](../login-troubleshooting.md).
4. Completar modelos, cadastros, execuções, aprovações, histórico e auditoria.
5. Implementar fotos privadas, geolocalização, e-mail, rotinas e lembretes;
   testar permissões, falhas, concorrência e repetição sem duplicidade.
6. Implementar Stripe em modo de teste, validar webhooks assinados, idempotência
   e reconciliação. Não criar assinaturas reais ou cobranças durante o ensaio.
7. Testar fluxo completo e acessibilidade em desktop e celular. Só depois
   preparar Capacitor, permissões nativas, autenticação e testes Android/iOS.
8. Quando o proprietário autorizar a etapa de dados reais, descobrir formatos
   de exportação, volume, identidade e mídias; ensaiar importação e conferência.
   A decisão atual é **não copiar dados de clientes**.
9. Planejar e ensaiar virada e retorno com backups, reconciliação incremental,
   controle de escritas e apenas um responsável por webhooks e agendamentos.
   Qualquer ação em produção ou publicação nas lojas exige aprovação explícita.

O [checklist detalhado](../migration/CHECKLIST.md) deve ser atualizado conforme
cada item for implementado e comprovado. Assinalar apenas o escopo efetivamente
testado, distinguindo testes simulados de funcionamento ponta a ponta.
