import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const navigate = useNavigate();
  const { user, logout, hasPermission } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '10px 20px',
        borderBottom: '2px solid #222',
        background: '#f9fafb',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <nav style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        <Link to="/" style={{ fontWeight: 700, textDecoration: 'none', color: '#111' }}>
          IssueTrack
        </Link>
        {user && hasPermission('CREATE_ISSUE') && (
          <Link to="/issues/new">+ Create Issue</Link>
        )}
        {user && hasPermission('MANAGE_ROLES') && (
          <Link to="/roles">Assign Roles</Link>
        )}
      </nav>

      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        {user ? (
          <>
            <span data-testid="nav-user">
              {user.name} ({user.role.name})
            </span>
            <button type="button" onClick={handleLogout}>
              Log Out
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Log In</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
    </header>
  );
}
