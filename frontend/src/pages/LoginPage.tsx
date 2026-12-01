import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../types/issue';
import styles from './IssueForm.module.css';

interface LoginLocationState {
  registeredEmail?: string;
  message?: string;
  from?: string;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LoginLocationState | null) ?? null;
  const { login } = useAuth();

  const [email, setEmail] = useState(state?.registeredEmail ?? '');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('E-mail and password are required.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(state?.from ?? '/');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Login failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className={styles.card} onSubmit={handleSubmit} noValidate>
      <h1 className={styles.header}>Log In (MA-2)</h1>

      {state?.message && (
        <div
          role="status"
          style={{
            marginBottom: 14,
            padding: '10px 12px',
            border: '2px solid #15803d',
            background: '#f0fdf4',
            color: '#166534',
            fontSize: 14,
          }}
        >
          {state.message}
        </div>
      )}

      <div className={styles.grid}>
        <label className={styles.label} htmlFor="login-email">
          E-mail*:
        </label>
        <input
          id="login-email"
          className={styles.input}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="user@example.com"
          required
        />

        <label className={styles.label} htmlFor="login-password">
          Password*:
        </label>
        <input
          id="login-password"
          className={styles.input}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>

      {error && (
        <div className={styles.errorBox} role="alert">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className={styles.actions}>
        <button type="submit" className={styles.primaryBtn} disabled={submitting}>
          {submitting ? 'Logging in...' : 'Log In'}
        </button>
        <Link className={styles.btn} to="/register" style={{ textDecoration: 'none', color: 'inherit' }}>
          Create Account
        </Link>
      </div>
    </form>
  );
}
