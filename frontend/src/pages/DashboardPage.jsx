import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { dashboardApi, subjectsApi } from '../api/services';
import { ErrorAlert, Spinner } from '../components/Feedback';
import ProgressBar from '../components/ProgressBar';

const hours = (minutes) => `${(minutes / 60).toFixed(1).replace('.', ',')}h`;
const weekday = (date) =>
  new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`))
    .replace('.', '');

export default function DashboardPage() {
  const [period, setPeriod] = useState('week');
  const [subjectId, setSubjectId] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [data, list] = await Promise.all([
        dashboardApi.get({ period, subjectId }),
        subjectsApi.list(),
      ]);
      setSummary(data);
      setSubjects(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [period, subjectId]);

  useEffect(() => { load(); }, [load]);

  if (loading && !summary) return <Spinner label="Calculando seu progresso..." />;

  const chartData = (summary?.timeline || []).map((point) => ({
    ...point,
    label: weekday(point.date),
    horas: Number((point.minutes / 60).toFixed(2)),
  }));

  return (
    <div className="page-stack">
      <ErrorAlert message={error} onClose={() => setError('')} />

      <div className="page-toolbar">
        <div>
          <h2>Seu progresso</h2>
          <p className="muted">
            {summary?.range
              ? `${new Date(`${summary.range.from}T00:00:00Z`).toLocaleDateString('pt-BR', { timeZone: 'UTC' })} a ${new Date(`${summary.range.to}T00:00:00Z`).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}`
              : 'Visão geral dos seus estudos'}
          </p>
        </div>
        <div className="toolbar-filters">
          <label className="select-field">
            <span className="sr-only">Matéria</span>
            <select
              value={subjectId}
              onChange={(event) => setSubjectId(event.target.value)}
              data-testid="subject-filter"
            >
              <option value="">Todas as matérias</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>{subject.name}</option>
              ))}
            </select>
          </label>
          <label className="select-field">
            <span className="sr-only">Período</span>
            <select value={period} onChange={(event) => setPeriod(event.target.value)} data-testid="period-filter">
              <option value="week">Esta semana</option>
              <option value="month">Este mês</option>
            </select>
          </label>
        </div>
      </div>

      {summary && (
        <>
          <div className="stat-grid">
            <article className="stat-card">
              <span className="stat-icon stat-indigo">◷</span>
              <div>
                <p>Horas estudadas</p>
                <strong data-testid="dashboard-hours">{hours(summary.totals.minutes)}</strong>
                <small>{summary.totals.sessionsCount} sessões no período</small>
              </div>
            </article>
            <article className="stat-card">
              <span className="stat-icon stat-orange">▲</span>
              <div>
                <p>Ofensiva</p>
                <strong data-testid="dashboard-streak">{summary.streak} {summary.streak === 1 ? 'dia' : 'dias'}</strong>
                <small>{summary.streak >= 5 ? 'Bônus de +50% ativo!' : '5 dias ativam o bônus'}</small>
              </div>
            </article>
            <article className="stat-card">
              <span className="stat-icon stat-emerald">◎</span>
              <div>
                <p>Meta semanal</p>
                <strong data-testid="dashboard-goal">{summary.goal.weeklyProgressPercent}%</strong>
                <small>{hours(summary.goal.weeklyMinutes)} de {hours(summary.goal.weeklyGoalMinutes)}</small>
              </div>
            </article>
            <article className="stat-card">
              <span className="stat-icon stat-violet">✦</span>
              <div>
                <p>Experiência</p>
                <strong data-testid="dashboard-xp">{summary.xp.total} XP</strong>
                <small>Nível {summary.xp.level} · {summary.xp.xpToNextLevel} XP para o próximo</small>
              </div>
            </article>
          </div>

          <div className="dashboard-grid">
            <section className="card chart-card">
              <header className="card-header">
                <div>
                  <h3>Tempo de estudo</h3>
                  <p className="muted">Horas por dia no período selecionado</p>
                </div>
              </header>
              <div className="chart-wrapper" data-testid="study-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8eaf2" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                    <Tooltip
                      cursor={{ fill: '#f1f2ff' }}
                      formatter={(value, name) => [`${value}h`, name === 'horas' ? 'Estudo' : name]}
                    />
                    <Bar dataKey="horas" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={38} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <aside className="dashboard-side">
              <section className="card">
                <header className="card-header"><h3>Metas por matéria</h3></header>
                {summary.bySubject.length === 0 ? (
                  <p className="muted">Cadastre uma matéria para acompanhar metas.</p>
                ) : (
                  <div className="goal-list">
                    {summary.bySubject.map((item) => (
                      <div key={item.id} className="goal-item">
                        <div className="goal-item-head">
                          <span className="dot" style={{ backgroundColor: item.color }} />
                          <strong>{item.name}</strong>
                          <small>{hours(item.minutes)}</small>
                        </div>
                        <ProgressBar
                          value={item.weeklyProgressPercent}
                          color={item.color}
                          showValue={false}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="card review-callout">
                <span className="review-callout-icon">↻</span>
                <div>
                  <h3>{summary.reviewsDue} {summary.reviewsDue === 1 ? 'revisão pendente' : 'revisões pendentes'}</h3>
                  <p className="muted">Tópicos com revisão espaçada vencida ou de hoje.</p>
                  <Link to="/reviews" className="button button-ghost button-small" data-testid="go-reviews">
                    Ver revisões →
                  </Link>
                </div>
              </section>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
