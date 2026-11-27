# Relatório de Bugs — StudyFlow

**Projeto:** StudyFlow MVP · **Release:** 1.0.0 · **Data do relatório:** 26/11/2026
**Responsável pela triagem:** Engenharia Fullstack / QA

Legenda de severidade: **Crítica** > **Alta** > **Média** > **Baixa**.

---

## BUG-001 — Datas calculadas em UTC desalinham ofensiva e revisões em fusos negativos

| Campo | Informação |
|---|---|
| **ID** | BUG-001 |
| **Título** | Datas de sessão, seed e vencimento usam UTC, gerando desvio de 1 dia no Brasil |
| **Severidade** | Média |
| **Prioridade** | Média |
| **Status** | **Em aberto** (limitação conhecida, planejada para a próxima iteração) |
| **Componente** | API — `src/utils/date.js`, `src/seed/index.js`, `src/services/sessions.js` |
| **Encontrado em** | Validação manual do seed + suíte `tests/api/reviews.test.js` |
| **Data de detecção** | 26/11/2026 |

### Ambiente

- Node.js 22.14.0, API em `http://localhost:4000`, SQLite em memória.
- Relógio local: `2026-11-26 23:01 (America/Sao_Paulo)` / `2026-11-27T02:01:25Z (UTC)`.

### Pré-condições

API iniciada com seed automático; usuário `carla@exemplo.com` autenticado.

### Passos para reproduzir

1. Definir `TZ=America/Sao_Paulo` e iniciar a API com `npm start` em `backend/`.
2. Obter token: `POST /api/auth/login` com `{ "email": "carla@exemplo.com", "password": "Senha123!" }`.
3. Consultar `GET /api/reviews` com o token.
4. Comparar a data local atual com o campo `dueDate` da revisão do tópico "Listas encadeadas".

### Resultado esperado

A sessão de teoria sobre "Listas encadeadas" foi registrada há 7 dias no calendário local do
usuário (19/11); a revisão deveria vencer em **26/11** (data local de hoje).

### Resultado obtido

A revisão vence em **27/11** porque o sistema calcula "hoje" e as datas do seed em UTC:

```json
{ "topic": "Listas encadeadas", "dueDate": "2026-11-27", "status": "pending" }
```

```text
$ date -u
2026-11-27T02:01:25Z
$ node -e "console.log(new Date().toISOString())"
2026-11-27T02:01:25.329Z
```

### Impacto

Usuários em fusos negativos podem ver a pendência de revisão (e a contagem de ofensiva)
deslocada em um dia no fim da noite. Não há perda de dados; o cálculo é consistente internamente,
porém divergente do calendário percebido pelo usuário.

### Causa raiz provável

`todayISO()` usa `Date.prototype.toISOString().slice(0, 10)` e o seed gera datas relativas em UTC.
Não existe timezone configurável por usuário nem normalização para data civil local.

### Sugestão de correção

1. Introduzir `APP_TIMEZONE` (padrão `UTC`) e calcular a data civil com `Intl.DateTimeFormat('en-CA', { timeZone })`.
2. Persistir a data da sessão já no timezone do usuário e documentar o contrato no Swagger.
3. Acrescentar testes com `TZ=America/Sao_Paulo` e `TZ=Asia/Tokyo`, incluindo mudança de DST.

### Workaround temporário

Considerar todas as datas como UTC (comportamento atual documentado no README) ou registrar
sessões antes das 21h no fuso `America/Sao_Paulo`.

---

## BUG-002 — Progresso semanal por matéria usava minutos de todo o período no dashboard mensal

| Campo | Informação |
|---|---|
| **ID** | BUG-002 |
| **Título** | `bySubject[].weeklyProgressPercent` calculado com o filtro de período, não com a semana |
| **Severidade** | Média |
| **Prioridade** | Média |
| **Status** | **Corrigido** |
| **Componente** | API — `src/services/dashboard.js` |
| **Encontrado em** | Revisão de código durante a implementação do dashboard (`CT-008`) |
| **Data de detecção** | 26/11/2026 |
| **Corrigido em** | 26/11/2026 (commit `fix(api): ...`) |

### Ambiente

Node.js 22.14.0, API com seed; usuário `carla@exemplo.com`; navegador Chromium.

### Passos para reproduzir

1. Autenticar como Carla.
2. Chamada direta: `GET /api/dashboard?period=month`.
3. Comparar `goal.weeklyProgressPercent` com `bySubject[0].weeklyProgressPercent`.
4. Alternar o período para `week` e observar que o percentual por matéria mudava sem qualquer nova sessão.

### Resultado esperado

O progresso **semanal** de cada matéria deve usar somente minutos estudados de segunda a domingo
da semana atual, comparados com `weeklyGoalMinutes`, independentemente de `period=week` ou `month`.

### Resultado obtido (antes da correção)

O serviço reutilizava `sessions.aggregateBySubject(userId, range.from, range.to)`, onde `range`
é o período escolhido. Com `period=month`, os minutos de todo o mês eram divididos pela meta
semanal e o valor era limitado a 100%, superestimando o progresso.

```js
// antes
Math.round((row.minutes / row.weeklyGoalMinutes) * 100)
```

### Impacto

Meta semanal distorcida quando o usuário visualizava o dashboard mensal, podendo indicar 100%
de conclusão antes de efetivamente atingir a meta da semana.

### Correção aplicada

Construído um mapa com os minutos agregados **da semana atual** e usado para o cálculo:

```js
const weeklyBySubject = new Map(
  sessions.aggregateBySubject(userId, week.from, week.to).map((row) => [row.id, row.minutes]),
);
weeklyProgressPercent: Math.min(
  100,
  Math.round(((weeklyBySubject.get(row.id) || 0) / row.weeklyGoalMinutes) * 100),
),
```

### Verificação

- Teste manual: `GET /api/dashboard?period=month` e `?period=week` retornam o mesmo
  `weeklyProgressPercent` por matéria.
- Cobertura automatizada: `tests/api/dashboard.test.js` (CT-008) e
  `tests/e2e/dashboard.spec.js`.

### Lição aprendida

Campos com sufixo `weekly*` devem ser derivados exclusivamente do intervalo da semana;
agregados de período devem ter nomes distintos (`minutesInPeriod`) para evitar reutilização
indevida.
