import { FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { editIssue, getIssue } from '../api/issues';
import { RichTextEditor } from '../components/RichTextEditor';
import { useMeta } from '../hooks/useMeta';
import { ApiError, Issue } from '../types/issue';
import styles from './IssueForm.module.css';

export function EditIssuePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const meta = useMeta();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [version, setVersion] = useState('');
  const [statusName, setStatusName] = useState('');
  const [name, setName] = useState('');
  const [typeId, setTypeId] = useState('');
  const [priorityId, setPriorityId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const hydrate = (issue: Issue) => {
    setVersion(issue.version);
    setStatusName(issue.status.name);
    setName(issue.name);
    setTypeId(issue.type.id);
    setPriorityId(issue.priority.id);
    setAssigneeId(issue.assignee?.id ?? '');
    setStartDate(issue.startDate);
    setDueDate(issue.dueDate ?? '');
    setDescription(issue.description ?? '');
    setConflict(false);
    setError(null);
    setFieldErrors({});
  };

  const loadIssue = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getIssue(id);
      hydrate(data);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Failed to load issue');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadIssue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setConflict(false);
    setFieldErrors({});

    if (dueDate && startDate && dueDate < startDate) {
      const msg = `Due date (${dueDate}) cannot be earlier than Start date (${startDate}).`;
      setFieldErrors({ dueDate: msg });
      setError(msg);
      return;
    }

    setSaving(true);
    try {
      const updated = await editIssue(id, {
        name: name.trim(),
        typeId,
        description: description.trim() ? description : null,
        assigneeId: assigneeId || null,
        priorityId,
        startDate,
        dueDate: dueDate || null,
        version,
      });
      navigate(`/issues/${updated.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setConflict(true);
          setError('Conflict: this issue was modified by another user. Please reload before saving.');
        } else {
          setError(err.message);
          if (err.fields) setFieldErrors(err.fields);
        }
      } else {
        setError('Failed to save changes.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className={styles.card}>Loading issue...</div>;
  if (loadError) return <div className={styles.card}>{loadError}</div>;

  return (
    <form className={styles.card} onSubmit={handleSubmit} noValidate>
      <h1 className={styles.header}>Edit Issue {id}</h1>

      <div className={styles.grid}>
        <label className={styles.label} htmlFor="edit-name">
          Issue Name*:
        </label>
        <input
          id="edit-name"
          className={styles.input}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={200}
        />
        {fieldErrors.name && <span className={styles.fieldError}>{fieldErrors.name}</span>}

        <label className={styles.label} htmlFor="edit-type">
          Type*:
        </label>
        <select id="edit-type" className={styles.select} value={typeId} onChange={(e) => setTypeId(e.target.value)}>
          {meta.types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>

        <label className={styles.label} htmlFor="edit-priority">
          Priority*:
        </label>
        <select
          id="edit-priority"
          className={styles.select}
          value={priorityId}
          onChange={(e) => setPriorityId(e.target.value)}
        >
          {meta.priorities.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <label className={styles.label}>Status*:</label>
        <div className={styles.readonly}>{statusName}</div>

        <label className={styles.label} htmlFor="edit-assignee">
          Assignee:
        </label>
        <select
          id="edit-assignee"
          className={styles.select}
          value={assigneeId}
          onChange={(e) => setAssigneeId(e.target.value)}
        >
          <option value="">Unassigned</option>
          {meta.users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>

        <label className={styles.label} htmlFor="edit-start">
          Start Date:
        </label>
        <input
          id="edit-start"
          className={styles.input}
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />

        <label className={styles.label} htmlFor="edit-due">
          Due Date:
        </label>
        <input
          id="edit-due"
          className={styles.input}
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
        {fieldErrors.dueDate && <span className={styles.fieldError}>{fieldErrors.dueDate}</span>}
      </div>

      <div className={styles.section}>
        <label className={styles.sectionTitle} htmlFor="edit-description">
          Description:
        </label>
        <RichTextEditor id="edit-description" value={description} onChange={setDescription} />
      </div>

      {error && (
        <div className={styles.errorBox} role="alert">
          {error}
          {conflict && (
            <div style={{ marginTop: 8 }}>
              <button type="button" className={styles.btn} onClick={() => void loadIssue()}>
                Discard My Changes &amp; Refresh
              </button>
            </div>
          )}
        </div>
      )}

      <div className={styles.actions}>
        <button type="button" className={styles.btn} onClick={() => navigate(`/issues/${id}`)} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className={styles.primaryBtn} disabled={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}