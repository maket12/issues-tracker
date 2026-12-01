import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { changeIssueStatus, deleteIssue, getIssue } from '../api/issues';
import { DeleteIssueModal } from '../components/DeleteIssueModal';
import { useAuth } from '../context/AuthContext';
import { useMeta } from '../hooks/useMeta';
import { ApiError, Issue } from '../types/issue';
import styles from './ViewIssuePage.module.css';

export function ViewIssuePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const meta = useMeta();
  const { hasPermission } = useAuth();

  const [issue, setIssue] = useState<Issue | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedStatus, setSelectedStatus] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusConflict, setStatusConflict] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const canEdit = hasPermission('EDIT_ISSUE');
  const canDelete = hasPermission('DELETE_ISSUE');

  const fetchIssue = async () => {
    setLoading(true);
    setError(null);
    setStatusMsg(null);
    setStatusConflict(false);
    try {
      const data = await getIssue(id);
      setIssue(data);
      setSelectedStatus(data.status.id);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 404) setError('Issue not found');
        else if (err.status === 403) setError('Access denied');
        else setError(err.message);
      } else {
        setError('Failed to load issue');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setStatusMsg(null);
    setStatusConflict(false);
    getIssue(id)
      .then((data) => {
        if (!active) return;
        setIssue(data);
        setSelectedStatus(data.status.id);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) {
          if (err.status === 404) setError('Issue not found');
          else if (err.status === 403) setError('Access denied');
          else setError(err.message);
        } else {
          setError('Failed to load issue');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleApplyStatus = async () => {
    if (!issue || !selectedStatus || selectedStatus === issue.status.id) return;
    setStatusMsg(null);
    setStatusConflict(false);
    try {
      const updated = await changeIssueStatus(issue.id, selectedStatus, issue.version);
      setIssue(updated);
      setSelectedStatus(updated.status.id);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setStatusConflict(true);
        setStatusMsg(
          'Conflict: this issue was modified by another user. Please reload before changing status.',
        );
      } else {
        setStatusMsg(err instanceof ApiError ? err.message : 'Failed to change status');
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!issue) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteIssue(issue.id);
      navigate('/');
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403) setDeleteError('Access denied');
        else if (err.status === 404) setDeleteError('Issue not found');
        else setDeleteError(err.message);
      } else {
        setDeleteError('Failed to delete issue');
      }
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <div className={styles.card}>Loading issue...</div>;
  if (error || !issue) {
    return (
      <div className={styles.card}>
        <div className={styles.errorBox} role="alert">
          {error ?? 'Issue not found'}
        </div>
        <div className={styles.footer}>
          <button type="button" className={styles.btn} onClick={() => navigate('/')}>
            Back to Board
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.card}>
      <div className={styles.topBar}>
        <h1 className={styles.title}>
          Issue {issue.id}: {issue.name}
        </h1>
        <div className={styles.topActions}>
          {canEdit && (
            <>
              <button type="button" className={styles.btn} onClick={() => navigate(`/issues/${issue.id}/edit`)}>
                Edit
              </button>
              <button type="button" className={styles.btn} onClick={() => navigate(`/issues/${issue.id}/attributes`)}>
                Attributes
              </button>
            </>
          )}
          {canDelete && (
            <button
              type="button"
              className={styles.dangerBtn}
              onClick={() => {
                setDeleteError(null);
                setShowDeleteModal(true);
              }}
            >
              Delete
            </button>
          )}
          <button type="button" className={styles.btn} onClick={() => navigate('/')}>
            Close
          </button>
        </div>
      </div>

      <table className={styles.metaTable}>
        <tbody>
          <tr>
            <th>Status:</th>
            <td>
              <select
                aria-label="Status"
                className={styles.statusSelect}
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
              >
                {meta.statuses.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </td>
            <th>Priority:</th>
            <td>{issue.priority.name}</td>
          </tr>
          <tr>
            <th>Type:</th>
            <td>{issue.type.name}</td>
            <th>Version:</th>
            <td>{issue.version}</td>
          </tr>
          <tr>
            <th>Author:</th>
            <td>{issue.author.name}</td>
            <th>Assignee:</th>
            <td>{issue.assignee ? issue.assignee.name : 'Unassigned'}</td>
          </tr>
          <tr>
            <th>Start Date:</th>
            <td>{issue.startDate}</td>
            <th>Due Date:</th>
            <td>{issue.dueDate ?? '—'}</td>
          </tr>
        </tbody>
      </table>

      <div className={styles.descriptionSection}>
        <h3>Description:</h3>
        <div className={styles.descriptionBox}>
          {issue.description ? issue.description : 'No description provided.'}
        </div>
      </div>

      {statusMsg && (
        <div className={styles.errorBox} role="alert">
          {statusMsg}
          {statusConflict && (
            <div style={{ marginTop: 8 }}>
              <button type="button" className={styles.btn} onClick={() => void fetchIssue()}>
                Reload Issue
              </button>
            </div>
          )}
        </div>
      )}

      <div className={styles.footer}>
        <button type="button" className={styles.btn} onClick={() => navigate('/')}>
          Back to Board
        </button>
        <button type="button" className={styles.btn} onClick={handleApplyStatus}>
          Apply New Status
        </button>
      </div>

      {showDeleteModal && (
        <DeleteIssueModal
          issueId={issue.id}
          issueName={issue.name}
          deleting={deleting}
          error={deleteError}
          onCancel={() => setShowDeleteModal(false)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}