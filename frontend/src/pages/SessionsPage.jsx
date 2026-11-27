import { useCallback, useEffect, useState } from 'react';
import { sessionsApi, subjectsApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { EmptyState, ErrorAlert, Spinner } from '../components/Feedback';
import Modal from '../components/Modal';

const TODAY = new Date().toISOString().slice(0, 10);
const EMPTY_FORM = {
  subjectId: '', date: TODAY, durationMinutes: '60', topic: '', type: 'teoria', startTime: '',
};
const TYPE_LABEL = { teoria: 'Teoria', exercicios: 'Exercícios', revisao: 'Revisão' };
const durationLabel = (minutes) =>
  minutes < 60
    ? `${minutes} min`
    : `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;

export default function SessionsPage() {
  const { refresh } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [filters, setFilters] = useState({ subjectId: '', type: '', from: '', to: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, subjectList] = await Promise.all([sessionsApi.list(filters), subjectsApi.list()]);
      setSessions(list);
      setSubjects(subjectList);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  function openCreate() {
    setEditing('new');
    setForm({ ...EMPTY_FORM, subjectId: subjects[0]?.id || '', date: TODAY });
    setFormError('');
    setSuccess('');
  }

  function openEdit(session) {
    setEditing(session);
    setForm({
      subjectId: session.subjectId,
      date: session.date,
      durationMinutes: String(session.durationMinutes),
      topic: session.topic,
      type: session.type,
      startTime: session.startTime || '',
    });
    setFormError('');
    setSuccess('');
  }

  async function save(event) {
    event.preventDefault();
    setFormError('');
    const payload = {
      subjectId: form.subjectId,
      date: form.date,
      durationMinutes: Number(form.durationMinutes),
      topic: form.topic.trim(),
      type: form.type,
      startTime: form.startTime || null,
    };
    try {
      if (editing === 'new') {
        const result = await sessionsApi.create(payload);
        setSuccess(
          `Sessão registrada! +${result.xpEarned} XP${result.bonusApplied ? ' (bônus de ofensiva aplicado)' : ''}${
            result.review ? ` · revisão agendada para ${new Date(`${result.review.dueDate}T00:00:00Z`).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}` : ''
          }.`,
        );
        await refresh();
      } else {
        await sessionsApi.update(editing.id, payload);
        setSuccess('Sessão atualizada.');
        await refresh();
      }
      setEditing(null);
      await load();
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function confirmDelete() {
    try {
      await sessionsApi.remove(deleting.id);
      setDeleting(null);
      await refresh();
      await load();
    } catch (err) {
      setError(err.message);
      setDeleting(null);
    }
  }

  const changeFilter = (field) => (event) =>
    setFilters((current) => ({ ...current, [field]: event.target.value }));

  return (
    <div className="page-stack">
      <div className="page-toolbar">
        <div>
          <h2>Histórico de estudos</h2>
          <p className="muted">Cada minuto registrado vira experiência.</p>
        </div>
        <button type="button" className="button button-primary" onClick={openCreate} data-testid="new-session">
          + Registrar sessão
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />
      {success && <div className="alert alert-success" role="status" data-testid="success-alert">{success}</div>}

      <section className="card filter-card">
        <div className="filter-grid">
          <label className="field">
            <span>Matéria</span>
            <select value={filters.subjectId} onChange={changeFilter('subjectId')} data-testid="filter-subject">
              <option value="">Todas</option>
              {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Tipo</span>
            <select value={filters.type} onChange={changeFilter('type')} data-testid="filter-type">
              <option value="">Todos</option>
              {Object.entries(TYPE_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="field">
            <span>De</span>
            <input type="date" value={filters.from} onChange={changeFilter('from')} data-testid="filter-from" />
          </label>
          <label className="field">
            <span>Até</span>
            <input type="date" value={filters.to} onChange={changeFilter('to')} data-testid="filter-to" />
          </label>
        </div>
      </section>

      {loading ? (
        <Spinner label="Carregando sessões..." />
      ) : sessions.length === 0 ? (
        <EmptyState
          icon="◷"
          title="Nenhuma sessão encontrada"
          description="Registre uma sessão ou ajuste os filtros."
          action={<button type="button" className="button button-primary" onClick={openCreate}>Registrar sessão</button>}
        />
      ) : (
        <section className="card table-card">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Data</th><th>Matéria</th><th>Tópico</th><th>Tipo</th>
                  <th>Duração</th><th>XP</th><th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((session) => (
                  <tr key={session.id} data-testid="session-row">
                    <td>{new Date(`${session.date}T00:00:00Z`).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</td>
                    <td>
                      <span className="subject-tag">
                        <span className="dot" style={{ backgroundColor: session.subjectColor }} />
                        {session.subjectName}
                      </span>
                    </td>
                    <td>{session.topic}</td>
                    <td><span className={`badge badge-${session.type}`}>{TYPE_LABEL[session.type]}</span></td>
                    <td>{durationLabel(session.durationMinutes)}</td>
                    <td>
                      <strong>+{session.xpEarned}</strong>
                      {session.bonusApplied && <span className="bonus-tag" title="Bônus de ofensiva">✦</span>}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button type="button" className="icon-button" onClick={() => openEdit(session)} aria-label="Editar sessão" data-testid="edit-session">✎</button>
                        <button type="button" className="icon-button danger" onClick={() => setDeleting(session)} aria-label="Excluir sessão" data-testid="delete-session">🗑</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {editing && (
        <Modal
          title={editing === 'new' ? 'Registrar sessão de estudo' : 'Editar sessão'}
          subtitle="Sessões de teoria geram uma revisão 7 dias depois."
          onClose={() => setEditing(null)}
          footer={
            <>
              <button type="button" className="button button-ghost" onClick={() => setEditing(null)}>Cancelar</button>
              <button type="submit" form="session-form" className="button button-primary" data-testid="session-save">Salvar sessão</button>
            </>
          }
        >
          <ErrorAlert message={formError} onClose={() => setFormError('')} />
          <form id="session-form" onSubmit={save} className="form-stack">
            <label className="field">
              <span>Matéria</span>
              <select
                value={form.subjectId}
                onChange={(event) => setForm({ ...form, subjectId: event.target.value })}
                data-testid="session-subject"
                required
              >
                <option value="">Selecione uma matéria</option>
                {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
              </select>
            </label>
            <div className="form-row">
              <label className="field">
                <span>Data</span>
                <input
                  type="date"
                  max={TODAY}
                  value={form.date}
                  onChange={(event) => setForm({ ...form, date: event.target.value })}
                  data-testid="session-date"
                  required
                />
              </label>
              <label className="field">
                <span>Duração (minutos)</span>
                <input
                  type="number"
                  min="1"
                  max="720"
                  value={form.durationMinutes}
                  onChange={(event) => setForm({ ...form, durationMinutes: event.target.value })}
                  data-testid="session-duration"
                  required
                />
              </label>
            </div>
            <label className="field">
              <span>Tópico estudado</span>
              <input
                type="text"
                value={form.topic}
                onChange={(event) => setForm({ ...form, topic: event.target.value })}
                placeholder="Ex.: Complexidade assintótica"
                data-testid="session-topic"
                required
                minLength={2}
              />
            </label>
            <div className="form-row">
              <label className="field">
                <span>Tipo de estudo</span>
                <select
                  value={form.type}
                  onChange={(event) => setForm({ ...form, type: event.target.value })}
                  data-testid="session-type"
                >
                  {Object.entries(TYPE_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Início (opcional)</span>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(event) => setForm({ ...form, startTime: event.target.value })}
                  data-testid="session-start"
                />
              </label>
            </div>
            <p className="hint">Limite: 720 minutos por sessão e por dia. Não é possível registrar datas futuras.</p>
          </form>
        </Modal>
      )}

      {deleting && (
        <Modal
          title="Excluir sessão?"
          subtitle={`“${deleting.topic}” · ${deleting.durationMinutes} min`}
          onClose={() => setDeleting(null)}
          footer={
            <>
              <button type="button" className="button button-ghost" onClick={() => setDeleting(null)}>Cancelar</button>
              <button type="button" className="button button-danger" onClick={confirmDelete} data-testid="confirm-delete-session">Excluir</button>
            </>
          }
        >
          <p>O XP concedido por esta sessão será estornado.</p>
        </Modal>
      )}
    </div>
  );
}
