import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ErrorAlert } from '../components/Feedback';

const DEMO = [
  { label: 'Iniciante', email: 'ana@exemplo.com' },
  { label: 'Intermediário', email: 'bruno@exemplo.com' },
  { label: 'Avançado (streak)', email: 'carla@exemplo.com' },
];

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const change = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await (mode === 'login' ? login : register)({
        ...(mode === 'register' ? { name: form.name } : {}),
        email: form.email,
        password: form.password,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="brand brand-hero">
          <span className="brand-mark">S</span>
          <div><strong>StudyFlow</strong><small>seu ritmo de estudo</small></div>
        </div>
        <h2>Transforme constância em resultado.</h2>
        <p>
          Organize matérias, registre sessões, acompanhe metas semanais e receba lembretes
          inteligentes de revisão espaçada.
        </p>
        <ul className="hero-features">
          <li><span>◷</span> Registre cada minuto de estudo</li>
          <li><span>↻</span> Revise tópicos 7 dias depois</li>
          <li><span>✦</span> Ganhe XP e bônus com sua ofensiva</li>
        </ul>
      </section>

      <section className="auth-card">
        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={mode === 'login' ? 'active' : ''}
            onClick={() => { setMode('login'); setError(''); }}
          >
            Entrar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={mode === 'register' ? 'active' : ''}
            onClick={() => { setMode('register'); setError(''); }}
          >
            Criar conta
          </button>
        </div>

        <h2>{mode === 'login' ? 'Bem-vindo de volta' : 'Comece agora'}</h2>
        <p className="muted">
          {mode === 'login'
            ? 'Entre para continuar sua jornada de estudos.'
            : 'Crie sua conta e monte seu plano de estudos.'}
        </p>

        <ErrorAlert message={error} onClose={() => setError('')} />

        <form onSubmit={onSubmit} className="form-stack">
          {mode === 'register' && (
            <label className="field">
              <span>Nome</span>
              <input
                type="text"
                value={form.name}
                onChange={change('name')}
                placeholder="Seu nome"
                data-testid="register-name"
                required
                minLength={2}
              />
            </label>
          )}
          <label className="field">
            <span>E-mail</span>
            <input
              type="email"
              value={form.email}
              onChange={change('email')}
              placeholder="voce@exemplo.com"
              data-testid={mode === 'login' ? 'login-email' : 'register-email'}
              required
            />
          </label>
          <label className="field">
            <span>Senha</span>
            <input
              type="password"
              value={form.password}
              onChange={change('password')}
              placeholder="Mínimo de 8 caracteres"
              data-testid={mode === 'login' ? 'login-password' : 'register-password'}
              required
              minLength={8}
            />
          </label>
          <button
            type="submit"
            className="button button-primary button-block"
            disabled={submitting}
            data-testid={mode === 'login' ? 'login-submit' : 'register-submit'}
          >
            {submitting ? 'Aguarde...' : mode === 'login' ? 'Entrar' : 'Criar conta'}
          </button>
        </form>

        {mode === 'login' && (
          <div className="demo-credentials">
            <p className="muted">Contas de demonstração · senha <strong>Senha123!</strong></p>
            <div className="demo-chips">
              {DEMO.map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  className="chip"
                  data-testid={`demo-${demo.label.split(' ')[0].toLowerCase()}`}
                  onClick={() => setForm((current) => ({ ...current, email: demo.email, password: 'Senha123!' }))}
                >
                  {demo.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
