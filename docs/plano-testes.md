# Plano de Testes Funcionais — StudyFlow

**Versão:** 1.0 · **Data:** 26/11/2026 · **Responsável:** Engenharia de Software / QA

## 1. Objetivo e escopo

Validar, do ponto de vista do usuário e da API, as funcionalidades de autenticação, gestão de
matérias, registro de sessões, dashboard analítico, gamificação e revisão espaçada,
incluindo as regras de negócio e o isolamento de dados entre usuários.

**Escopo:** frontend web (React), API REST (Express/SQLite em memória) e documentação Swagger.
**Fora de escopo:** persistência permanente, deploy, testes de carga e segurança invasiva.

## 2. Ambiente de teste

| Item | Valor |
|---|---|
| Node.js | 22.14.0 |
| API | `http://localhost:4000` (SQLite em memória com seed) |
| Web | `http://localhost:5173` (Chromium headless via Playwright) |
| Usuários | `ana@exemplo.com`, `bruno@exemplo.com`, `carla@exemplo.com` (senha `Senha123!`) |
| Massa inicial | 3 usuários, 4 matérias, 10 sessões |

## 3. Casos de teste

### CT-001 — Login e recuperação da sessão

- **Funcionalidade:** Autenticação JWT
- **Prioridade:** Alta
- **Pré-condição:** API e frontend disponíveis; usuário `carla@exemplo.com` cadastrado.
- **Passos:**
  1. Acessar `http://localhost:5173/login`.
  2. Informar e-mail `carla@exemplo.com` e senha `Senha123!`.
  3. Clicar em "Entrar".
  4. Recarregar a página.
- **Resultado esperado:** redirect para `/dashboard`; nome e XP da usuária exibidos; sessão mantida após reload via token no `localStorage`.
- **Automação:** `tests/e2e/dashboard.spec.js`, `tests/api/auth.test.js`.

### CT-002 — Cadastro de novo usuário e isolamento inicial

- **Funcionalidade:** Registro + isolamento de dados
- **Prioridade:** Alta
- **Pré-condição:** E-mail novo (não cadastrado).
- **Passos:**
  1. Na tela de login, abrir aba "Criar conta".
  2. Preencher nome, e-mail e senha (mín. 8 caracteres).
  3. Confirmar cadastro.
  4. Navegar por Dashboard, Matérias e Sessões.
- **Resultado esperado:** usuário autenticado; dashboard com `0,0h`, streak `0 dias`; nenhuma matéria/sessão dos usuários de teste é exibida; logout retorna ao login.
- **Automação:** `tests/e2e/registration.spec.js`, `tests/api/auth.test.js`.

### CT-003 — CRUD de matérias

- **Funcionalidade:** Matérias/Disciplinas
- **Prioridade:** Alta
- **Pré-condição:** Usuário autenticado (Carla).
- **Passos:**
  1. Acessar "Matérias" e clicar em "+ Nova matéria".
  2. Informar nome, cor `#0EA5E9` e meta de 6h semanais; salvar.
  3. Verificar card exibido com progresso 0%.
  4. Editar o nome da matéria; salvar.
  5. Excluir a matéria e confirmar.
- **Resultado esperado:** criação, edição e exclusão refletidas na listagem; exclusão remove também sessões/revisões vinculadas (cascade).
- **Automação:** `tests/e2e/subjects.spec.js`, `tests/api/subjects.test.js`.

### CT-004 — Registro de sessão e concessão de XP

- **Funcionalidade:** Sessões de estudo + gamificação
- **Prioridade:** Alta
- **Pré-condição:** Carla autenticada (ofensiva ativa de 7 dias).
- **Passos:**
  1. Acessar "Sessões" e clicar em "+ Registrar sessão".
  2. Selecionar "Estruturas de Dados", data de hoje, 30 minutos, tipo "Teoria", tópico "Grafos e Árvores".
  3. Salvar.
  4. Conferir aviso de XP e o dashboard.
- **Resultado esperado:** mensagem com **+450 XP** (30 × 10 × 1,5) e bônus de ofensiva; linha presente na tabela; XP total do usuário incrementado em 450.
- **Automação:** `tests/e2e/sessions.spec.js`, `tests/api/gamification.test.js`.

### CT-005 — Gatilho de revisão espaçada

- **Funcionalidade:** Revisão espaçada
- **Prioridade:** Alta
- **Pré-condição:** Sessão de teoria registrada conforme CT-004.
- **Passos:**
  1. Acessar "Revisões" (aba Pendentes).
  2. Localizar o tópico "Grafos e Árvores".
  3. Verificar data de vencimento (hoje + 7 dias).
  4. Clicar em "Marcar como revisado" e abrir aba "Concluídas".
- **Resultado esperado:** revisão criada com vencimento exatamente 7 dias após a sessão; após conclusão, sai de Pendentes e aparece em Concluídas.
- **Automação:** `tests/e2e/sessions.spec.js`, `tests/api/reviews.test.js`.

### CT-006 — Limite de duração e sobreposição

- **Funcionalidade:** Validação de limites
- **Prioridade:** Alta
- **Pré-condição:** Usuário Ana autenticado; matéria Matemática disponível.
- **Passos:**
  1. Registrar sessão de 700 minutos em uma data passada.
  2. Tentar registrar 30 minutos na mesma data.
  3. Tentar registrar sessão com `startTime` 14:00 e depois outra 14:30 no mesmo dia.
  4. Tentar registrar sessão única de 721 minutos via API.
- **Resultado esperado:** item 2 rejeitado com `422 BUSINESS_RULE` ("Limite diário"); item 3 rejeitado com `409 CONFLICT`; item 4 rejeitado com `422`.
- **Automação:** `tests/e2e/validation.spec.js`, `tests/api/sessions.test.js`.

### CT-007 — Rejeição de data futura

- **Funcionalidade:** Validação de datas
- **Prioridade:** Alta
- **Pré-condição:** Usuário Ana autenticado.
- **Passos:**
  1. Abrir formulário de sessão.
  2. Informar data 3 dias à frente (burlar o atributo `max` via DevTools para teste de API/UI) e duração 30 min.
  3. Salvar.
- **Resultado esperado:** erro "Não é permitido registrar sessões com data futura" exibido; nenhuma sessão criada.
- **Automação:** `tests/e2e/validation.spec.js`, `tests/api/sessions.test.js`.

### CT-008 — Dashboard com filtros e metas semanais

- **Funcionalidade:** Dashboard analítico
- **Prioridade:** Média
- **Pré-condição:** Carla autenticada (7 sessões no seed).
- **Passos:**
  1. Acessar Dashboard; observar horas, streak, meta e XP.
  2. Alternar período para "Este mês".
  3. Filtrar por "Estruturas de Dados".
- **Resultado esperado:** cards atualizados; série diária renderizada; período e filtro aplicados; somente dados da matéria selecionada; progresso semanal calculado sobre a meta da semana atual.
- **Automação:** `tests/e2e/dashboard.spec.js`, `tests/api/dashboard.test.js`.

### CT-009 — Isolamento entre usuários

- **Funcionalidade:** Segurança / autorização
- **Prioridade:** Alta
- **Pré-condição:** Tokens de Ana e Carla.
- **Passos:**
  1. Com token de Ana, tentar `GET`, `PUT` e `DELETE` em uma matéria de Carla.
  2. Tentar concluir uma revisão de Carla.
  3. Consultar `/api/dashboard?subjectId=<matéria de Bruno>` com token de Carla.
- **Resultado esperado:** todas as operações retornam `404 NOT_FOUND`; dados de Carla permanecem intactos.
- **Automação:** `tests/api/subjects.test.js`, `tests/api/reviews.test.js`, `tests/api/dashboard.test.js`.

## 4. Critérios de aceitação

- 100% dos casos CT-001 a CT-009 executados com resultado esperado.
- Nenhum erro 500 nos cenários executados.
- Todas as respostas de erro seguem o envelope `{ error: { code, message, details } }`.
- Suítes automatizadas: **23 testes de API** e **5 cenários E2E** aprovados.

## 5. Rastreabilidade

| Caso | Teste automatizado |
|---|---|
| CT-001 | `auth.test.js`, `dashboard.spec.js` |
| CT-002 | `registration.spec.js`, `auth.test.js` |
| CT-003 | `subjects.spec.js`, `subjects.test.js` |
| CT-004 | `sessions.spec.js`, `gamification.test.js` |
| CT-005 | `sessions.spec.js`, `reviews.test.js` |
| CT-006 | `validation.spec.js`, `sessions.test.js` |
| CT-007 | `validation.spec.js`, `sessions.test.js` |
| CT-008 | `dashboard.spec.js`, `dashboard.test.js` |
| CT-009 | `subjects.test.js`, `reviews.test.js`, `dashboard.test.js` |
