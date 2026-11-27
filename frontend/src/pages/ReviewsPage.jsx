import { useCallback, useEffect, useState } from 'react';
import { reviewsApi, subjectsApi } from '../api/services';
import { EmptyState, ErrorAlert, Spinner } from '../components/Feedback';

const formatDate = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('pt-BR', { timeZone: 'UTC' });

export default function ReviewsPage() {
  const [status, setStatus] = useState('pending');
  const [subjectId, setSubjectId] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, subjectList] = await Promise.all([
        reviewsApi.list({ status, subjectId }),
        subjectsApi.list(),
      ]);
      setReviews(list);
      setSubjects(subjectList);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [status, subjectId]);

  useEffect(() => { load(); }, [load]);

  async function complete(review) {
    try {
      await reviewsApi.complete(review.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-toolbar">
        <div>
          <h2>Revisão espaçada</h2>
          <p className="muted">Todo tópico de teoria volta para você 7 dias depois.</p>
        </div>
        <label className="select-field">
          <span className="sr-only">Filtrar por matéria</span>
          <select value={subjectId} onChange={(event) => setSubjectId(event.target.value)} data-testid="review-subject-filter">
            <option value="">Todas as matérias</option>
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
          </select>
        </label>
      </div>

      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={status === 'pending'}
          className={status === 'pending' ? 'active' : ''}
          onClick={() => setStatus('pending')}
          data-testid="review-tab-pending"
        >
          Pendentes
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={status === 'completed'}
          className={status === 'completed' ? 'active' : ''}
          onClick={() => setStatus('completed')}
          data-testid="review-tab-completed"
        >
          Concluídas
        </button>
      </div>

      <ErrorAlert message={error} onClose={() => setError('')} />

      {loading ? (
        <Spinner label="Carregando revisões..." />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon="↻"
          title={status === 'pending' ? 'Tudo em dia!' : 'Nenhuma revisão concluída'}
          description={status === 'pending'
            ? 'Não há revisões pendentes para o filtro atual.'
            : 'Conclua uma revisão para vê-la aqui.'}
        />
      ) : (
        <div className="review-grid">
          {reviews.map((review) => (
            <article className={`card review-card ${review.overdue ? 'overdue' : ''}`} key={review.id} data-testid="review-row">
              <div className="review-card-head">
                <span className="subject-tag">
                  <span className="dot" style={{ backgroundColor: review.subjectColor }} />
                  {review.subjectName}
                </span>
                {review.overdue && <span className="badge badge-overdue">atrasada {review.daysOverdue}d</span>}
              </div>
              <h3>{review.topic}</h3>
              <p className="muted">
                {status === 'pending' ? `Revisar em ${formatDate(review.dueDate)}` : `Concluída em ${formatDate((review.completedAt || review.dueDate).slice(0, 10))}`}
              </p>
              {status === 'pending' && (
                <button
                  type="button"
                  className="button button-primary button-small"
                  onClick={() => complete(review)}
                  data-testid="review-complete"
                >
                  Marcar como revisado ✓
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
