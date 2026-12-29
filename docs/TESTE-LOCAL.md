# Teste local sem banco

Este modo é destinado à visualização das telas e ao gerenciamento local de
planos. Não é um sistema de produção nem uma autenticação segura.

Na raiz do projeto, execute:

```sh
npm install
npm run dev:local-test
```

Acesse http://127.0.0.1:5174/ e entre com:

- E-mail: `admin@local.test`
- Senha: `teste-local`

No menu superadmin, use **Ver telas do sistema** para acessar as telas
operacionais. Use **Voltar ao superadmin** para retornar.

Os quatro planos consultados no Base44 são copiados ao armazenamento local do
navegador na primeira abertura da tela de planos. Alterações, inclusões e
exclusões de planos permanecem apenas nesse navegador; limpar os dados do site
as remove e na próxima abertura os planos copiados são restaurados. A sessão
fica na aba do navegador. Nenhuma empresa, usuário de cliente, assinatura,
execução ou fotografia é pré-carregada.

As outras telas podem ser visualizadas vazias. Cadastros, execução de
checklists, fotos, autenticação social, e-mails, automações e pagamentos não
estão implementados neste modo; não representam testes funcionais completos.
Chamadas de rede feitas pela aplicação são bloqueadas, e a política da página
restringe recursos externos. O servidor escuta apenas `127.0.0.1`. O modo se
recusa a iniciar como build de produção ou fora de localhost. Não use dados reais.

O projeto ainda depende do Base44 no modo original; este teste local não
representa a conclusão da migração para Supabase.
