# Pull Request (preparado)

**Título:** `feat: deliver StudyFlow MVP (API + web + testes + docs)`

| Campo | Valor |
|---|---|
| **Branch de origem** | `feat/study-manager-mvp` |
| **Branch de destino** | `main` |
| **Tipo** | Feature / MVP completo |
| **Status** | Pronto para revisão |
| **Relacionado** | README, plano de testes e bug report incluídos neste PR |

## Resumo

Entrega o MVP completo da plataforma StudyFlow:

- **API REST** em Express com SQLite em memória, seed automático, autenticação JWT,
  autorização por usuário, validação padronizada e documentação OpenAPI 3.0 com Swagger UI.
- **Regras de negócio**: XP (10/min), bônus de +50% após 5 dias consecutivos, limite de
  720 min por sessão e por dia, bloqueio de datas futuras, sobreposição de horários e
  revisão espaçada 7 dias após sessões de teoria.
- **Frontend responsivo** em React/Vite com login/cadastro, rotas protegidas, dashboard
  analítico com filtros, CRUD de matérias, registro de sessões e gestão de revisões.
- **Testes**: 23 casos de API (Mocha/Chai/Supertest) e 5 cenários E2E (Playwright com
  Page Objects, fixtures e helpers).
- **Documentação**: README detalhado, especificação Swagger, plano de testes funcionais
  (9 casos) e relatório com 2 bugs (1 corrigido, 1 em aberto).

## Commits semânticos

| Commit | Contexto |
|---|---|
| `chore: bootstrap studyflow monorepo structure` | Estrutura inicial, ignore e exemplos de env |
| `feat(api): implement rest api with sqlite memory, jwt and swagger` | Camadas, seed e OpenAPI |
| `test(api): add mocha, chai and supertest suites` | Testes de API e helpers/fixtures |
| `feat(web): build react dashboard, subjects, sessions and reviews` | Frontend completo |
| `test(e2e): add playwright suites with page objects and fixtures` | Testes end-to-end |
| `docs: add readme, test plan, bug report and pr description` | Documentação |

## Evidências de validação

```text
backend  → 23 passing (2s)
frontend → 5 passed (8.6s)
vite build → ✓ built successfully
GET /api-docs/ → 200
GET /api/health → { "status": "ok", "database": "sqlite-memory", "seeded": true }
```

## Checklist do autor

- [x] Código modularizado em camadas (controllers, services, repositories).
- [x] Erros HTTP padronizados com `error.code`, `message` e `details`.
- [x] Isolamento de dados validado por testes de API e E2E.
- [x] Seed com 3 usuários, 4 matérias e 10 sessões, incluindo revisão vencendo hoje.
- [x] Swagger UI disponível em `/api-docs`.
- [x] Testes automatizados de API e E2E executando com sucesso.
- [x] Documentação de instalação, execução, regras e URLs.
- [x] Plano de testes funcionais e bug report em `docs/`.
- [ ] Revisão de código aprovada.
- [ ] CI configurada (próximo passo).

## Como publicar e abrir o PR

O repositório foi inicializado localmente e não possui remote configurado. Após adicionar o
remote do GitHub:

```bash
git remote add origin <URL_DO_REPOSITORIO>
git push -u origin main
git push -u origin feat/study-manager-mvp
gh pr create --base main --head feat/study-manager-mvp \
  --title "feat: deliver StudyFlow MVP (API + web + testes + docs)" \
  --body-file docs/pull-request.md
```

Se preferir abrir pela interface: GitHub → **Pull requests** → **New pull request** →
`base: main` ← `compare: feat/study-manager-mvp`, usando o texto deste arquivo como descrição.
