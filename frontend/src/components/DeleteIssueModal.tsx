import styles from './DeleteIssueModal.module.css';

interface DeleteIssueModalProps {
  issueId: string;
  issueName: string;
  deleting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteIssueModal({
  issueId,
  issueName,
  deleting,
  error,
  onCancel,
  onConfirm,
}: DeleteIssueModalProps) {
  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
      <div className={styles.modal}>
        <h2 id="delete-modal-title" className={styles.title}>
          Confirm Issue Deletion
        </h2>
        <p className={styles.message}>Are you sure you want to permanently delete issue:</p>
        <p className={styles.issueRef}>
          &quot;{issueId}: {issueName}&quot;?
        </p>
        <p className={styles.warning}>Warning: This action cannot be undone.</p>
        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}
        <div className={styles.actions}>
          <button type="button" className={styles.btn} onClick={onCancel} disabled={deleting}>
            Cancel
          </button>
          <button type="button" className={styles.dangerBtn} onClick={onConfirm} disabled={deleting}>
            {deleting ? 'Deleting...' : 'Confirm Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}