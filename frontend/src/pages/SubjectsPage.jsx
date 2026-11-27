import { useCallback, useEffect, useState } from 'react';
import { subjectsApi } from '../api/services';
import { EmptyState, ErrorAlert, Spinner } from '../components/Feedback';
import Modal from '../components/Modal';
import ProgressBar from '../components/ProgressBar';

const EMPTY_FORM = { name: '', color: '#6366f1', goalHours: '5' };
const hours = (minutes) => `${(minutes / 60).toFixed(1).replace('.', ',')}h`;

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSubjects(await subjectsApi.list());
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  function openCreate() {
    setEditing('new');
    setForm(EMPTY_FORM);
    setFormError('');
  }

  function openEdit(subject) {
    setEditing(subject);
    setForm({
      name: subject.name,
      color: subject.color,
      goalHours: String(Number((subject.weeklyGoalMinutes / 60).toFixed(2))),
    });
    setFormError('');
  }

  async function save(event) {
    event.preventDefault();
    setFormError('');
    const weeklyGoalMinutes = Math.round(Number(form.goalHours) * 60);
    if (form.name.trim().length < 2 || !Number.isFinite(weeklyGoalMinutes) || weeklyGoalMinutes < 1) {
      setFormError('Informe um nome e uma meta semanal maior que zero.');
      return;
    }
    try {
      const payload = { name: form.name.trim(), color: form.color, weeklyGoalMinutes };
      if (editing === 'new') await subjectsApi.create(payload);
      else await subjectsApi.update(editing.id, payload);
      setEditing(null);
      await load();
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function confirmDelete() {
    try {
      await subjectsApi.remove(deleting.id);
      setDeleting(null);
      await load();
    } catch (err) {
      setError(err.message);
      setDeleting(null);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-toolbar">
        <div>
          <h2>Suas matérias</h2>
          <p className="muted">Defina cores e metas semanais para cada disciplina.</p>
        </div>
        <button type="button" className="button button-primary" onClick={openCreate} data-testid="new-subject">
          + Nova matéria
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {loading ? (
        <Spinner label="Carregando matérias..." />
      ) : subjects.length === 0 ? (
        <EmptyState
          title="Nenhuma matéria ainda"
          description="Crie sua primeira matéria para começar a registrar sessões."
          action={<button type="button" className="button button-primary" onClick={openCreate}>Criar matéria</button>}
        />
      ) : (
        <div className="subject-grid">
          {subjects.map((subject) => (
            <article className="card subject-card" key={subject.id} data-testid="subject-card">
              <div className="subject-card-head">
                <span className="subject-swatch" style={{ backgroundColor: subject.color }} />
                <div>
                  <h3>{subject.name}</h3>
                  <p className="muted">Meta: {hours(subject.weeklyGoalMinutes)} por semana</p>
                </div>
              </div>
              <ProgressBar value={subject.weeklyProgressPercent} color={subject.color} label="Progresso semanal" />
              <div className="subject-card-footer">
                <span className="muted">{subject.sessionsInPeriod} sessões · {hours(subject.minutesInPeriod)}</span>
                <div className="row-actions">
                  <button type="button" className="button button-ghost button-small" onClick={() => openEdit(subject)} data-testid="edit-subject">
                    Editar
                  </button>
                  <button type="button" className="button button-danger-ghost button-small" onClick={() => setDeleting(subject)} data-testid="delete-subject">
                    Excluir
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing && (
        <Modal
          title={editing === 'new' ? 'Nova matéria' : 'Editar matéria'}
          subtitle="A meta é contabilizada de segunda a domingo."
          onClose={() => setEditing(null)}
          footer={
            <>
              <button type="button" className="button button-ghost" onClick={() => setEditing(null)}>Cancelar</button>
              <button type="submit" form="subject-form" className="button button-primary" data-testid="subject-save">Salvar</button>
            </>
          }
        >
          <ErrorAlert message={formError} onClose={() => setFormError('')} />
          <form id="subject-form" onSubmit={save} className="form-stack">
            <label className="field">
              <span>Nome da matéria</span>
              <input
                type="text"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Ex.: Matemática"
                data-testid="subject-name"
                required
              />
            </label>
            <div className="form-row">
              <label className="field">
                <span>Cor de identificação</span>
                <input
                  type="color"
                  value={form.color}
                  onChange={(event) => setForm({ ...form, color: event.target.value })}
                  data-testid="subject-color"
                />
              </label>
              <label className="field">
                <span>Meta semanal (horas)</span>
                <input
                  type="number"
                  min="0.5"
                  max="168"
                  step="0.5"
                  value={form.goalHours}
                  onChange={(event) => setForm({ ...form, goalHours: event.target.value })}
                  data-testid="subject-goal"
                  required
                />
              </label>
            </div>
          </form>
        </Modal>
      )}

      {deleting && (
        <Modal
          title="Excluir matéria?"
          subtitle={`Isso também removerá as sessões e revisões de “${deleting.name}”.`}
          onClose={() => setDeleting(null)}
          footer={
            <>
              <button type="button" className="button button-ghost" onClick={() => setDeleting(null)}>Cancelar</button>
              <button type="button" className="button button-danger" onClick={confirmDelete} data-testid="confirm-delete-subject">
                Excluir
              </button>
            </>
          }
        >
          <p>Esta ação não pode ser desfeita.</p>
        </Modal>
      )}
    </div>
  );
}
