import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: '◧' },
  { to: '/subjects', label: 'Matérias', icon: '▤' },
  { to: '/sessions', label: 'Sessões', icon: '◷' },
  { to: '/reviews', label: 'Revisões', icon: '↻' },
];

const TITLES = {
  '/dashboard': 'Dashboard',
  '/subjects': 'Minhas matérias',
  '/sessions': 'Sessões de estudo',
  '/reviews': 'Revisões espaçadas',
};

export default function Layout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <span className="brand-mark">S</span>
          <div>
            <strong>StudyFlow</strong>
            <small>seu ritmo de estudo</small>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Navegação principal">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              data-testid={`nav-${item.to.slice(1)}`}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-tip">
          <strong>+50% de XP</strong>
          <p>Ao estudar 5 dias seguidos, sua ofensiva turbina os ganhos.</p>
        </div>

        <div className="sidebar-user">
          <div className="avatar" aria-hidden="true">{user?.name?.charAt(0).toUpperCase()}</div>
          <div className="user-meta">
            <strong>{user?.name}</strong>
            <small>{user?.email}</small>
          </div>
          <button
            type="button"
            className="icon-button logout-button"
            onClick={logout}
            data-testid="logout"
            aria-label="Sair"
            title="Sair"
          >
            ⎋
          </button>
        </div>
      </aside>

      {menuOpen && <div className="sidebar-overlay" onClick={() => setMenuOpen(false)} />}

      <div className="main-column">
        <header className="topbar">
          <button
            type="button"
            className="menu-button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Abrir menu"
          >
            ☰
          </button>
          <h1>{TITLES[location.pathname] || 'StudyFlow'}</h1>
          <div className="topbar-level" data-testid="header-level">
            Nível {user?.level ?? 1} · {user?.xp ?? 0} XP
          </div>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
