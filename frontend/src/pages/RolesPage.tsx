import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { assignUserRole, listRoles, listUsers } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { ApiError, Ref } from '../types/issue';
import styles from './IssueForm.module.css';

export function RolesPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading, isProviderMounted, hasPermission, refreshUser } = useAuth();

  const [users, setUsers] = useState<Ref[]>([]);
  const [roles, setRoles] = useState<Ref[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState('');

  const [loadingData, setLoadingData] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const canManageRoles = hasPermission('MANAGE_ROLES');

  useEffect(() => {
    if (authLoading) return;
    if (isProviderMounted && !user) {
      setLoadingData(false);
      return;
    }
    if (isProviderMounted && !canManageRoles) {
      setLoadingData(false);
      return;
    }

    let active = true;
    setLoadingData(true);
    setError(null);
    Promise.all([listUsers(), listRoles()])
      .then(([usersList, rolesList]) => {
        if (!active) return;
        setUsers(usersList);
        setRoles(rolesList);
        if (usersList.length > 0) setSelectedUserId(usersList[0].id);
        if (rolesList.length > 0) setSelectedRoleId(rolesList[0].id);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : 'Failed to load users and roles');
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, isProviderMounted, user, canManageRoles]);

  if (authLoading || loadingData) {
    return <div className={styles.card}>Loading role management...</div>;
  }

  if (isProviderMounted && !user) {
    return (
      <div className={styles.card}>
        <div className={styles.errorBox} role="alert">
          Authentication required. Please log in to manage roles.
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.primaryBtn} onClick={() => navigate('/login')}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  if (isProviderMounted && !canManageRoles) {
    return (
      <div className={styles.card}>
        <div className={styles.errorBox} role="alert">
          Access denied: MANAGE_ROLES permission is required.
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.btn} onClick={() => navigate('/')}>
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!selectedUserId || !selectedRoleId) {
      setError('Both target user and role are required.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await assignUserRole(selectedUserId, selectedRoleId);
      setSuccessMsg(`Role "${updated.role.name}" assigned to ${updated.name}.`);
      if (user && updated.id === user.id) {
        await refreshUser();
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to assign role.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className={styles.card} onSubmit={handleSubmit} noValidate>
      <h1 className={styles.header}>Assign Role to User (MA-3)</h1>

      <div className={styles.grid}>
        <label className={styles.label} htmlFor="role-target-user">
          Target User*:
        </label>
        <select
          id="role-target-user"
          className={styles.select}
          value={selectedUserId}
          onChange={(e) => setSelectedUserId(e.target.value)}
        >
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} ({u.id})
            </option>
          ))}
        </select>

        <label className={styles.label} htmlFor="role-select">
          New Role*:
        </label>
        <select
          id="role-select"
          className={styles.select}
          value={selectedRoleId}
          onChange={(e) => setSelectedRoleId(e.target.value)}
        >
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} ({r.id})
            </option>
          ))}
        </select>
      </div>

      {successMsg && (
        <div
          role="status"
          style={{
            marginTop: 14,
            padding: '10px 12px',
            border: '2px solid #15803d',
            background: '#f0fdf4',
            color: '#166534',
            fontSize: 14,
          }}
        >
          {successMsg}
        </div>
      )}

      {error && (
        <div className={styles.errorBox} role="alert">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className={styles.actions}>
        <button type="button" className={styles.btn} onClick={() => navigate('/')}>
          Back to Home
        </button>
        <button type="submit" className={styles.primaryBtn} disabled={submitting}>
          {submitting ? 'Assigning...' : 'Assign Role'}
        </button>
      </div>
    </form>
  );
}
