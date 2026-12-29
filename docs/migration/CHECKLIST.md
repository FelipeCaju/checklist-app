# Acompanhamento da migração

Atualizado em 28/12/2026. `[x]` significa concluído e verificado no escopo
descrito; itens maiores permanecem abertos até que todo o fluxo seja testado.
O projeto Base44 original e seus serviços de produção ficam fora do escopo de
alterações.

## Cópia e preparação

- [x] Preparar modo de visualização local sem banco, com superadmin de teste, planos copiados e demais registros inicialmente vazios.
- [x] Copiar código, documentação, configurações úteis e testes sem copiar Git, dependências, builds, vínculo Base44 ou segredos.
- [x] Incorporar o commit `95ef47a` e preservar na cópia a alteração local do dashboard; conferir arquivos rastreados.
- [x] Inicializar repositório Git local independente, sem remoto.
- [x] Criar exemplo de configuração sem segredos e regras para ignorar exportações locais.
- [x] Instalar CLI Supabase no projeto e criar configuração local sem vínculo remoto; migrações habilitadas e e-mails locais capturados.
- [x] Registrar diagnóstico, plano de migração e análise preliminar de tecnologias e custos.
- [ ] Disponibilizar Docker e Supabase CLI localmente, ou projeto Supabase separado de testes.
- [ ] Configurar ambientes independentes de desenvolvimento, testes e futura produção.
- [ ] Definir com o proprietário a estratégia para testar todos os fluxos sem preencher a prévia com clientes ou outros registros fictícios; testes técnicos anteriores usaram dados sintéticos efêmeros.
- [ ] Fazer revisão adicional de segredos e dados antes de qualquer futuro commit ou publicação.

## Banco e acesso

- [x] Criar fundação inicial para empresas, perfis, modelos e execuções; testar isolamento de leitura e bloqueio de escritas com PostgreSQL em memória.
- [x] Criar tabelas iniciais de clientes, funcionários, produtos, locais e rotinas; testar isolamento de leitura, vínculos entre empresas e unicidade de rotina por data em PostgreSQL em memória.
- [x] Criar tabelas iniciais de planos, assinaturas e auditoria; testar leitura financeira por diretor da empresa ou administrador ativo, e auditoria somente por administrador, em PostgreSQL em memória.
- [x] Criar registros privados iniciais para eventos Stripe e intenções de lembrete, com unicidade e bloqueio de acesso a clientes, testados em PostgreSQL em memória.
- [x] Implementar e testar operações iniciais de criar, editar e excluir clientes com autorização por empresa e auditoria transacional em PostgreSQL em memória.
- [x] Preparar e testar um repositório de clientes com dependência Supabase injetada; integração com a interface e Supabase real permanece pendente.
- [x] Implementar e testar operações iniciais de criar, editar e excluir produtos com autorização por empresa e auditoria transacional em PostgreSQL em memória.
- [x] Preparar e testar um repositório de produtos com dependência Supabase injetada; integração com a interface e Supabase real permanece pendente.
- [x] Implementar e testar gravação inicial de locais, isolamento, auditoria e validação de coordenadas e raio em PostgreSQL em memória.
- [x] Preparar e testar repositório de locais com dependência Supabase injetada; integração com mapa, interface e Supabase real permanece pendente.
- [ ] Converter os 12 modelos para PostgreSQL, com campos, relacionamentos, validações e índices.
- [ ] Definir e testar mapeamento entre IDs antigos e novos.
- [ ] Implementar RLS e isolamento entre empresas para leituras, escritas e arquivos.
- [ ] Implementar perfis e operações privilegiadas, sem confiar em dados de autorização enviados pelo cliente.
- [ ] Implementar trilha de auditoria.
- [ ] Testar acesso entre empresas, escalada de privilégios e operações por perfil.

## Autenticação e usuários

- [ ] Migrar login, cadastro, confirmação, recuperação e alteração de senha.
- [x] Preparar adaptador de autenticação injetável para e-mail, confirmação, recuperação e provedores sociais, testado com serviços simulados; integração e testes com Supabase Auth real continuam pendentes.
- [ ] Configurar e testar Google, Microsoft e Apple com credenciais de teste.
- [ ] Definir MFA e testar cadastro, desafio, recuperação e gerenciamento de fatores.
- [ ] Migrar convites, ativação, desativação e gerenciamento de usuários.
- [ ] Confirmar se identidades e senhas são exportáveis; caso não sejam, preparar redefinição e comunicação.

## Funcionalidades

- [ ] Substituir chamadas Base44 em telas e componentes por serviços independentes.
- [ ] Migrar cadastros de empresas, funcionários, clientes, produtos e locais.
- [ ] Migrar criação, edição, publicação e arquivamento de modelos.
- [ ] Migrar execução, acompanhamento, aprovação, correção e histórico de checklists.
- [ ] Preservar respostas, observações, versões, localização e demais informações.
- [ ] Migrar planos, limites e funcionalidades disponíveis por assinatura.
- [ ] Testar fluxos completos e todos os perfis em ambiente isolado, conforme a estratégia de dados aprovada pelo proprietário.

## Arquivos e integrações

- [ ] Implementar upload e acesso privado às fotos por empresa.
- [ ] Testar compressão, HEIC/HEIF, falhas e retomada de uploads.
- [ ] Preparar cópia de fotos e mapeamento das URLs antigas para objetos novos.
- [ ] Conferir quantidade, tamanho e hashes das fotos importadas.
- [ ] Testar geolocalização, permissões, precisão e regras de distância.
- [ ] Avaliar limites, custos e condições dos serviços de mapas e geocodificação.
- [ ] Configurar e testar e-mail transacional isolado.

## Funções e automações

- [ ] Substituir as dez funções de servidor Base44.
- [ ] Implementar execuções recorrentes com unicidade e tratamento de concorrência.
- [ ] Implementar lembretes com registro durável e proteção contra duplicação.
- [ ] Testar fuso, horários, falhas, retries e execução simultânea.
- [ ] Definir transferência controlada de responsabilidade dos agendamentos na virada.

## Stripe

- [ ] Implementar checkout e assinaturas no novo backend usando Stripe de teste.
- [ ] Validar assinatura dos webhooks e processar eventos de forma idempotente.
- [ ] Inventariar eventos, preços e planos atuais por acesso somente leitura autorizado.
- [ ] Planejar vínculo com clientes e assinaturas existentes sem criar cobranças na importação.
- [ ] Testar pagamento, falha, cancelamento, renovação e repetição de eventos.

## Dados e conferência

- [x] Criar comparador local de contagens e hashes com testes sintéticos.
- [ ] Confirmar formatos e meios de exportação de entidades, usuários e arquivos.
- [ ] Levantar quantidades de registros e volume de fotos.
- [ ] Construir e testar exportadores e importadores de acordo com os formatos reais.
- [ ] Ensaiar importação em ambiente isolado e conferir contagens, relacionamentos, conteúdo e fotos.
- [ ] Registrar e resolver divergências; manter backups e mapa de IDs fora do Git.

## Android e iOS

- [ ] Adicionar Capacitor após estabilizar os fluxos web independentes.
- [ ] Definir nomes, IDs, contas de desenvolvedor e assinatura.
- [ ] Criar projetos Android e iOS e testar câmera, fotos, localização, navegação e login em dispositivos.
- [ ] Configurar permissões, links de retorno e informações de privacidade.
- [ ] Preparar testes nas lojas; publicação depende de aprovação posterior.

## Decisões pendentes

- [ ] Definir necessidade de funcionamento offline e tratamento de sincronização e conflitos.
- [ ] Escolher região e requisitos de privacidade, retenção e backup.
- [ ] Definir orçamento e avaliar custos com dados, tráfego, fotos, e-mail, SMS e backups.
- [ ] Decidir estratégia de senhas se não for possível migrá-las.
- [ ] Confirmar conta Stripe e estratégia para assinaturas existentes.

## Virada e retorno

- [ ] Ensaiar importação, validação e retorno, incluindo dados criados após a virada.
- [ ] Definir janela, responsáveis, comunicação e critérios de aceitação.
- [ ] Preparar cópia final, reconciliação incremental e controle de novas escritas.
- [ ] Transferir webhooks e agendamentos sem duplicar cobranças, rotinas ou lembretes.
- [ ] Validar autenticação, acesso, dados, fotos, pagamentos e automações antes de liberar clientes.
- [ ] Solicitar autorização específica antes de qualquer operação em produção.

## Pendências conhecidas de verificação

- O teste existente `mobile-menu.test.mjs` espera uma classe ausente em `Layout.jsx`; investigar comportamento antes de alterar a interface.
- O build atual ainda requer Base44 em tempo de execução. A independência ainda não foi implementada.
- O teste PostgreSQL em memória não substitui testes no Supabase local: Auth, Storage, migrações reais, políticas completas e operações de escrita ainda precisam de validação.
- A unicidade de rotina por data não substitui um gerador transacional, o tratamento de concorrência ou a conferência de eventuais duplicatas antes da importação.
- A unicidade dos registros Stripe e de lembretes não implementa webhook, processamento transacional, agendamento nem garantia de entrega única; a integração com o provedor ainda precisa ser projetada e testada.
