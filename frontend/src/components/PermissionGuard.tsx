import { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from '../pages/IssueForm.module.css';
import { Permission } from '../types/auth';

interface PermissionGuardProps {
  permission?: Permission;
  children: ReactNode;
}

export function PermissionGuard({ permission, children }: PermissionGuardProps) {
  const navigate = useNavigate();
  const { user, loading, isProviderMounted, hasPermission } = useAuth();

  if (!isProviderMounted) {
    return <>{children}</>;
  }

  if (loading) {
    return <div className={styles.card}>Checking permissions...</div>;
  }

  if (!user) {
    return (
      <div className={styles.card}>
        <div className={styles.errorBox} role="alert">
          Authentication required. Please log in to continue.
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.primaryBtn} onClick={() => navigate('/login')}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  if (permission && !hasPermission(permission)) {
    return (
      <div className={styles.card}>
        <div className={styles.errorBox} role="alert">
          Access denied: {permission} permission is required.
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.btn} onClick={() => navigate('/')}>
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
