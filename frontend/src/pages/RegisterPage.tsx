import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser } from '../api/auth';
import { ApiError } from '../types/issue';
import styles from './IssueForm.module.css';

function isStrongPassword(password: string): boolean {
  if (password.length < 8 || password.length > 72) return false;
  const hasLetter = /\p{L}/u.test(password);
  const hasDigit = /\d/.test(password);
  return hasLetter && hasDigit;
}

export function RegisterPage() {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const nextFieldErrors: Record<string, string> = {};

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      nextFieldErrors.name = 'Name is required.';
    } else if (trimmedName.length > 100) {
      nextFieldErrors.name = 'Name must be at most 100 characters.';
    }

    if (!trimmedEmail || !/\S+@\S+\.\S+/.test(trimmedEmail)) {
      nextFieldErrors.email = 'Valid e-mail is required.';
    }

    if (!isStrongPassword(password)) {
      nextFieldErrors.password = 'Password must be 8-72 characters and contain letters and digits.';
    }

    if (password !== confirmPassword) {
      nextFieldErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError('Please fix the validation errors below.');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const created = await registerUser({
        name: trimmedName,
        email: trimmedEmail,
        password,
      });
      navigate('/login', {
        state: {
          registeredEmail: created.email,
          message: `Account created for ${created.name} (${created.role.name}). Please log in.`,
        },
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fields) setFieldErrors(err.fields);
      } else {
        setError('Registration failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className={styles.card} onSubmit={handleSubmit} noValidate>
      <h1 className={styles.header}>Register (MA-1)</h1>

      <div className={styles.grid}>
        <label className={styles.label} htmlFor="reg-name">
          Name*:
        </label>
        <input
          id="reg-name"
          className={styles.input}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          placeholder="Your full name"
          required
        />
        {fieldErrors.name && <div className={styles.fieldError}>{fieldErrors.name}</div>}

        <label className={styles.label} htmlFor="reg-email">
          E-mail*:
        </label>
        <input
          id="reg-email"
          className={styles.input}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={255}
          placeholder="user@example.com"
          required
        />
        {fieldErrors.email && <div className={styles.fieldError}>{fieldErrors.email}</div>}

        <label className={styles.label} htmlFor="reg-password">
          Password*:
        </label>
        <input
          id="reg-password"
          className={styles.input}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="8-72 chars, letters and digits"
          required
        />
        {fieldErrors.password && <div className={styles.fieldError}>{fieldErrors.password}</div>}

        <label className={styles.label} htmlFor="reg-confirm">
          Confirm Password*:
        </label>
        <input
          id="reg-confirm"
          className={styles.input}
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        {fieldErrors.confirmPassword && (
          <div className={styles.fieldError}>{fieldErrors.confirmPassword}</div>
        )}
      </div>

      {error && (
        <div className={styles.errorBox} role="alert">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className={styles.actions}>
        <button type="submit" className={styles.primaryBtn} disabled={submitting}>
          {submitting ? 'Registering...' : 'Register'}
        </button>
        <Link className={styles.btn} to="/login" style={{ textDecoration: 'none', color: 'inherit' }}>
          Already have an account? Log In
        </Link>
      </div>
    </form>
  );
}
