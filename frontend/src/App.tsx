import { useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useNavigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { PermissionGuard } from './components/PermissionGuard';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CreateIssuePage } from './pages/CreateIssuePage';
import { EditIssuePage } from './pages/EditIssuePage';
import { FillAttributesPage } from './pages/FillAttributesPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { RolesPage } from './pages/RolesPage';
import { ViewIssuePage } from './pages/ViewIssuePage';

function HomeStub() {
  const [issueId, setIssueId] = useState('ISS-1');
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();

  return (
    <div style={{ maxWidth: 640, margin: '32px auto', fontFamily: 'system-ui, sans-serif' }}>
      <h1>IssueTrack — Issue Management &amp; Access Control</h1>

      {user ? (
        <div
          style={{
            marginBottom: 16,
            padding: '10px 14px',
            border: '1px solid #d1d5db',
            borderRadius: 6,
            background: '#f9fafb',
          }}
        >
          <div>
            Signed in as <strong>{user.name}</strong> ({user.email}) — Role:{' '}
            <strong>{user.role.name}</strong>
          </div>
          <div style={{ fontSize: 12, color: '#4b5563', marginTop: 4 }}>
            Permissions: {user.permissions.length ? user.permissions.join(', ') : 'None'}
          </div>
        </div>
      ) : (
        <div style={{ marginBottom: 16 }}>
          Please <Link to="/login">Log In</Link> or <Link to="/register">Register</Link> to manage
          issues.
        </div>
      )}

      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16 }}>
        {hasPermission('CREATE_ISSUE') && <Link to="/issues/new">+ Create Issue</Link>}
        {hasPermission('MANAGE_ROLES') && <Link to="/roles">Assign Roles</Link>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (issueId.trim()) navigate(`/issues/${issueId.trim()}`);
        }}
        style={{ display: 'flex', gap: 8 }}
      >
        <input
          value={issueId}
          onChange={(e) => setIssueId(e.target.value)}
          placeholder="ISS-1"
          aria-label="Issue ID"
        />
        <button type="submit">Open Issue</button>
      </form>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Navbar />
        <Routes>
          <Route path="/" element={<HomeStub />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/roles"
            element={
              <PermissionGuard permission="MANAGE_ROLES">
                <RolesPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/issues/new"
            element={
              <PermissionGuard permission="CREATE_ISSUE">
                <CreateIssuePage />
              </PermissionGuard>
            }
          />
          <Route
            path="/issues/:id"
            element={
              <PermissionGuard permission="VIEW_ISSUE">
                <ViewIssuePage />
              </PermissionGuard>
            }
          />
          <Route
            path="/issues/:id/attributes"
            element={
              <PermissionGuard permission="EDIT_ISSUE">
                <FillAttributesPage />
              </PermissionGuard>
            }
          />
          <Route
            path="/issues/:id/edit"
            element={
              <PermissionGuard permission="EDIT_ISSUE">
                <EditIssuePage />
              </PermissionGuard>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
