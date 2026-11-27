# StudyFlow — Gestão e acompanhamento de estudos

Plataforma web fullstack para estudantes organizarem matérias, registrarem sessões de estudo,
acompanharem metas semanais, evoluírem em XP/ofensiva (*streak*) e receberem lembretes de
**revisão espaçada**. O projeto é composto por uma API REST (Express + SQLite em memória) e
um frontend responsivo (React + Vite), com documentação OpenAPI, testes automatizados de API
e end-to-end e plano de testes funcional.

---

## Sumário

- [Arquitetura](#arquitetura)
- [Stack e requisitos](#stack-e-requisitos)
- [Instalação e execução](#instalação-e-execução)
- [URLs importantes](#urls-importantes)
- [Usuários de teste e massa inicial](#usuários-de-teste-e-massa-inicial)
- [Regras de negócio](#regras-de-negócio)
- [Endpoints da API](#endpoints-da-api)
- [Testes automatizados](#testes-automatizados)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Documentação adicional](#documentação-adicional)
- [Limitações conhecidas](#limitações-conhecidas)

---

## Arquitetura

A API segue separação em camadas, com injeção de dependências explícita em `src/app.js`:

```
HTTP → routes → middlewares (auth/validação) → controllers → services → repositories → SQLite
```

- **Routes**: definem caminhos, middlewares e contrato de cada endpoint.
- **Middlewares**: autenticação JWT e validação/normalização de payload e query strings.
- **Controllers**: adaptam `req`/`res` e devolvem o envelope padrão `{ data: ... }`.
- **Services**: regras de negócio (XP, ofensiva, limites, revisão espaçada, isolamento), transações e cálculos do dashboard.
- **Repositories**: acesso a dados via SQL parametrizado, sempre filtrando por `user_id`.
- **Banco**: SQLite **em memória** (`node:sqlite`), criado por instância — cada suíte de testes recebe um banco isolado e com seed automático.

O frontend usa React com Context API para autenticação, React Router para proteção de rotas,
cliente `fetch` centralizado (`src/api/client.js`) e Page Objects nos testes E2E.

### Convenções de resposta

Sucesso:

```json
{ "data": { "id": "...", "name": "Algoritmos" } }
```

Erro:

```json
{ "error": { "code": "BUSINESS_RULE", "message": "Não é permitido registrar sessões com data futura.", "details": { "date": "2030-01-01" } } }
```

Códigos: `VALIDATION_ERROR` (400), `UNAUTHORIZED` (401), `NOT_FOUND` (404), `CONFLICT` (409),
`BUSINESS_RULE` (422), `INTERNAL_ERROR` (500).

---

## Stack e requisitos

| Camada | Tecnologia |
|---|---|
| Backend | Node.js 22.5+, Express 4, `node:sqlite` (SQLite em memória), JWT (`jsonwebtoken`), bcrypt, Swagger UI |
| Frontend | React 18, Vite 6, React Router 6, Recharts |
| Testes de API | Mocha, Chai, Supertest |
| Testes E2E | Playwright (Chromium) com Page Objects e fixtures |

> **Requisito importante:** o módulo nativo `node:sqlite` está disponível a partir do Node 22.5.
> Use Node 22.5+ (testado em Node 22.14).

---

## Instalação e execução

### 1. Instalar dependências

```bash
# na raiz do projeto
cd backend && npm install
cd ../frontend && npm install
cd ..
```

Opcionalmente copie os arquivos de ambiente:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 2. Subir a API (terminal 1)

```bash
cd backend
npm run dev          # ou: npm start
```

A API sobe em `http://localhost:4000` e já executa o seed automaticamente.

### 3. Subir o frontend (terminal 2)

```bash
cd frontend
npm run dev
```

O Vite sobe em `http://localhost:5173`.

### 4. Build de produção do frontend

```bash
cd frontend
npm run build        # gera frontend/dist
npm run preview      # serve em http://localhost:4173
```

Na raiz também há atalhos: `npm run dev:api`, `npm run dev:web`, `npm run build`,
`npm run test:api` e `npm run test:e2e`.

---

## URLs importantes

| Recurso | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Base URL da API | http://localhost:4000/api |
| Swagger UI (documentação interativa) | http://localhost:4000/api-docs |
| Health check | http://localhost:4000/api/health |
| Especificação OpenAPI | [`backend/swagger.yaml`](backend/swagger.yaml) |

---

## Usuários de teste e massa inicial

Todos os usuários usam a senha **`Senha123!`**.

| Usuário | E-mail | Perfil | Dados pré-carregados |
|---|---|---|---|
| Ana Iniciante | `ana@exemplo.com` | Iniciante | 1 matéria (Matemática), **0 sessões**, 0 XP — ideal para testar o fluxo do zero |
| Bruno Intermediário | `bruno@exemplo.com` | Intermediário | 2 matérias (Algoritmos e Inglês), 3 sessões nos últimos dias |
| Carla Avançada | `carla@exemplo.com` | Avançada | 1 matéria (Estruturas de Dados), 7 sessões em dias consecutivos, **ofensiva de 7 dias e 5.550 XP com bônus ativo** |

Total de seed: **3 usuários, 4 matérias, 10 sessões**. Sessões de teoria geram revisões
automáticas; uma delas (Carla, "Listas encadeadas") vence **exatamente hoje**, permitindo
validar a regra de revisão espaçada sem esperar 7 dias.

As datas do seed são calculadas relativamente ao dia da inicialização da API, então a massa
de dados permanece atualizada quando o servidor é reiniciado.

---

## Regras de negócio

### 1. XP e gamificação

- Cada sessão concede **10 XP por minuto estudado**.
- Ao atingir **5 dias consecutivos** de estudo, o usuário passa a receber **+50% de XP**
  nas sessões seguintes enquanto a sequência não for quebrada.
  - Ex.: 60 min com bônus = `60 × 10 × 1,5 = 900 XP`.
  - Ex.: 60 min sem bônus = `600 XP`.
- O XP é registrado na sessão (`xp_earned`, `bonus_applied`) e acumulado no usuário.
  Excluir uma sessão estorna o XP correspondente; editar recalcula a diferença.
- Cada 500 XP equivale a 1 nível.

### 2. Limites e sobreposição

- Uma única sessão não pode exceder **720 minutos (12h)** → `422 BUSINESS_RULE`.
- O total de estudo em um mesmo dia também não pode exceder **720 minutos** → `422`.
- **Não é permitido registrar sessões com data futura** → `422`.
- Quando `startTime` é informado (formato `HH:mm`), sessões com intervalos que se cruzam no
  mesmo dia são rejeitadas → `409 CONFLICT`.

### 3. Revisão espaçada

Ao concluir uma sessão do tipo **`teoria`**, o sistema cria automaticamente uma pendência de
revisão para o **mesmo tópico** com vencimento **exatamente 7 dias após a data da sessão**.
A tela "Revisões" destaca atrasos e permite marcar a revisão como concluída.

### 4. Isolamento de dados

Todas as consultas e mutações são filtradas pelo `user_id` obtido do token JWT. Recursos de
outros usuários retornam `404 NOT_FOUND` (em vez de `403`, evitando vazamento de existência).
Isso vale para matérias, sessões, revisões e filtros do dashboard.

---

## Endpoints da API

| Método | Endpoint | Descrição |
|---|---|---|
| `POST` | `/api/auth/register` | Cadastro com hash bcrypt e emissão de JWT |
| `POST` | `/api/auth/login` | Login e emissão de JWT |
| `GET` | `/api/auth/me` | Usuário autenticado |
| `GET/POST` | `/api/subjects` | Listar / criar matérias |
| `GET/PUT/DELETE` | `/api/subjects/:id` | Detalhar / editar / excluir matéria |
| `GET/POST` | `/api/sessions` | Listar (filtros `subjectId`, `type`, `from`, `to`) / registrar sessão |
| `GET/PUT/DELETE` | `/api/sessions/:id` | Detalhar / editar / excluir sessão |
| `GET` | `/api/reviews` | Listar revisões (`status`, `subjectId`) |
| `PATCH` | `/api/reviews/:id/complete` | Concluir revisão |
| `GET` | `/api/dashboard` | Resumo (`period=week\|month`, `subjectId`) |
| `GET` | `/api/health` | Health check |

Todas as rotas exceto `/auth/register`, `/auth/login` e `/health` exigem
`Authorization: Bearer <token>`. A especificação completa está em `backend/swagger.yaml`
e pode ser explorada em http://localhost:4000/api-docs.

---

## Testes automatizados

### API (Mocha + Chai + Supertest)

```bash
cd backend && npm test
```

Suítes em `backend/tests/api/`:

- `auth.test.js` — cadastro/login/me, duplicidade, senha inválida, ausência de token.
- `subjects.test.js` — CRUD e isolamento entre usuários.
- `sessions.test.js` — limite de 720 min, data futura, limite diário, sobreposição e 404.
- `gamification.test.js` — XP por minuto, bônus de ofensiva, quebra de sequência e estorno.
- `reviews.test.js` — revisão 7 dias após teoria, conclusão e isolamento.
- `dashboard.test.js` — agregados, filtros, períodos e erros padronizados.

São **23 casos** executados com banco SQLite isolado por suíte. Helpers em
`tests/api/helpers/setup.js` e fixtures em `tests/api/fixtures/data.js`.

### E2E (Playwright)

```bash
cd frontend
npx playwright install chromium   # primeira vez
npm run test:e2e
```

O Playwright sobe automaticamente API e frontend. Suítes em `frontend/tests/e2e/`:

- `dashboard.spec.js` — ofensiva, XP, metas e filtros.
- `subjects.spec.js` — criar, editar e excluir matéria pela interface.
- `sessions.spec.js` — registrar teoria, XP com bônus, revisão agendada e conclusão.
- `validation.spec.js` — erros de limite diário e data futura exibidos na UI.
- `registration.spec.js` — cadastro novo, isolamento de dados e logout.

São **5 cenários** com Page Objects (`tests/e2e/pages/`), fixtures de autenticação
(`tests/e2e/fixtures/`) e helpers de data (`tests/e2e/helpers/`).

### Plano de testes funcionais e bugs

Veja [`docs/plano-testes.md`](docs/plano-testes.md) e [`docs/bug-report.md`](docs/bug-report.md).

---

## Estrutura do repositório

```
.
├── backend/
│   ├── src/{config,database,repositories,services,controllers,middlewares,routes,utils,seed}/
│   ├── swagger.yaml
│   └── tests/api/{helpers,fixtures}/*.test.js
├── frontend/
│   ├── src/{api,components,context,pages,styles}/
│   ├── playwright.config.js
│   └── tests/e2e/{pages,fixtures,helpers}/*.spec.js
├── docs/
│   ├── plano-testes.md
│   ├── bug-report.md
│   └── pull-request.md
└── README.md
```

---

## Documentação adicional

- [Plano de testes funcionais](docs/plano-testes.md)
- [Relatório de bugs](docs/bug-report.md)
- [Pull Request preparado](docs/pull-request.md)

## Versionamento

Branch principal: `main`. Branch de desenvolvimento deste MVP: `feat/study-manager-mvp`.
Os commits seguem Conventional Commits divididos por contexto (`feat(api)`, `feat(web)`,
`test`, `docs`, `chore`). O resumo do PR está em `docs/pull-request.md`.

---

## Limitações conhecidas

- O banco é **em memória**: ao reiniciar a API, o seed é recriado e alterações são perdidas (isso é intencional conforme o requisito).
- Datas são tratadas em **UTC** (`YYYY-MM-DD`), o que pode gerar diferença de um dia para usuários em fusos negativos no fim da noite (ver bug report BUG-001).
- O segredo JWT padrão serve apenas para desenvolvimento; defina `JWT_SECRET` em produção.
- Sem persistência de refresh token; expiração padrão do JWT: 7 dias.
