import { FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { fillIssueAttributes, getIssue } from '../api/issues';
import { useMeta } from '../hooks/useMeta';
import { ApiError, Issue } from '../types/issue';
import styles from './IssueForm.module.css';

export function FillAttributesPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const meta = useMeta();

  const [original, setOriginal] = useState<Issue | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [typeId, setTypeId] = useState('');
  const [priorityId, setPriorityId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');

  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const applyIssue = (issue: Issue) => {
    setName(issue.name);
    setTypeId(issue.type.id);
    setPriorityId(issue.priority.id);
    setAssigneeId(issue.assignee?.id ?? '');
    setStartDate(issue.startDate);
    setDueDate(issue.dueDate ?? '');
    setValidationError(null);
    setFieldErrors({});
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    getIssue(id)
      .then((issue) => {
        if (!active) return;
        setOriginal(issue);
        applyIssue(issue);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof ApiError ? err.message : 'Failed to load issue');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleReset = () => {
    if (original) applyIssue(original);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setFieldErrors({});

    if (dueDate && startDate && dueDate < startDate) {
      const msg = `Due date (${dueDate}) cannot be earlier than Start date (${startDate}).`;
      setFieldErrors({ dueDate: msg });
      setValidationError(msg);
      return;
    }

    setSaving(true);
    try {
      const updated = await fillIssueAttributes(id, {
        name: name.trim(),
        typeId,
        description: original?.description ?? null,
        assigneeId: assigneeId || null,
        priorityId,
        startDate,
        dueDate: dueDate || null,
      });
      setOriginal(updated);
      navigate(`/issues/${updated.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) {
          setFieldErrors(err.fields);
          setValidationError(Object.values(err.fields).join('; '));
        } else {
          setValidationError(err.message);
        }
      } else {
        setValidationError('Failed to save attributes.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className={styles.card}>Loading issue...</div>;
  if (loadError) return <div className={styles.card}>{loadError}</div>;

  return (
    <form className={styles.card} onSubmit={handleSubmit} noValidate>
      <h1 className={styles.header}>Fill Issue Attributes ({id})</h1>

      <div className={styles.grid}>
        <label className={styles.label} htmlFor="attr-name">
          Issue Name*:
        </label>
        <input
          id="attr-name"
          className={styles.input}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        {fieldErrors.name && <span className={styles.fieldError}>{fieldErrors.name}</span>}

        <label className={styles.label} htmlFor="attr-type">
          Type*:
        </label>
        <select id="attr-type" className={styles.select} value={typeId} onChange={(e) => setTypeId(e.target.value)}>
          {meta.types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>

        <label className={styles.label} htmlFor="attr-priority">
          Priority*:
        </label>
        <select
          id="attr-priority"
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
        <div className={styles.readonly}>{original?.status.name}</div>

        <label className={styles.label} htmlFor="attr-assignee">
          Assignee:
        </label>
        <select
          id="attr-assignee"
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

        <label className={styles.label} htmlFor="attr-start">
          Start Date:
        </label>
        <input
          id="attr-start"
          className={styles.input}
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />

        <label className={styles.label} htmlFor="attr-due">
          Due Date:
        </label>
        <input
          id="attr-due"
          className={styles.input}
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
      </div>

      {validationError && (
        <div className={styles.errorBox} role="alert">
          <strong>Validation Error:</strong> {validationError}
        </div>
      )}

      <div className={styles.actions}>
        <button type="button" className={styles.btn} onClick={handleReset} disabled={saving}>
          Reset Values
        </button>
        <button type="submit" className={styles.primaryBtn} disabled={saving}>
          {saving ? 'Saving...' : 'Save Attributes'}
        </button>
      </div>
    </form>
  );
}