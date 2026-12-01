import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createIssue, fillIssueAttributes } from '../api/issues';
import { RichTextEditor } from '../components/RichTextEditor';
import { useMeta } from '../hooks/useMeta';
import { ApiError } from '../types/issue';
import styles from './IssueForm.module.css';

interface CreateIssuePageProps {
  currentUserName?: string;
}

export function CreateIssuePage({ currentUserName }: CreateIssuePageProps) {
  const navigate = useNavigate();
  const meta = useMeta();
  const today = new Date().toISOString().slice(0, 10);

  const [name, setName] = useState('');
  const [typeId, setTypeId] = useState(meta.types[0]?.id ?? '');
  const [priorityId, setPriorityId] = useState('high');
  const [assigneeId, setAssigneeId] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (meta.types.length > 0 && !meta.types.some((t) => t.id === typeId)) {
      setTypeId(meta.types[0].id);
    }
  }, [meta.types, typeId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const localErrors: Record<string, string> = {};
    if (!name.trim()) localErrors.name = 'Issue name is required';
    if (!typeId) localErrors.typeId = 'Type is required';
    if (dueDate && startDate && dueDate < startDate) {
      localErrors.dueDate = `Due date (${dueDate}) cannot be earlier than Start date (${startDate}).`;
    }
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setError(Object.values(localErrors).join(' '));
      return;
    }

    setSubmitting(true);
    try {
      const created = await createIssue({
        name: name.trim(),
        typeId,
        description: description.trim() ? description : null,
      });

      const hasExtraAttributes = Boolean(
        assigneeId || dueDate || priorityId !== created.priority.id || startDate !== created.startDate,
      );
      if (hasExtraAttributes) {
        await fillIssueAttributes(created.id, {
          name: created.name,
          typeId,
          description: description.trim() ? description : null,
          assigneeId: assigneeId || null,
          priorityId,
          startDate: startDate || created.startDate,
          dueDate: dueDate || null,
        });
      }

      navigate(`/issues/${created.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fields) setFieldErrors(err.fields);
      } else {
        setError('Failed to create issue. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className={styles.card} onSubmit={handleSubmit} noValidate>
      <h1 className={styles.header}>Create New Issue</h1>

      <div className={styles.grid}>
        <label className={styles.label}>Author (Auto):</label>
        <div className={styles.readonly}>{currentUserName ?? meta.currentUserName}</div>

        <label className={styles.label} htmlFor="issue-name">
          Issue Name*:
        </label>
        <input
          id="issue-name"
          className={styles.input}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={200}
          required
        />
        {fieldErrors.name && <span className={styles.fieldError}>{fieldErrors.name}</span>}

        <label className={styles.label} htmlFor="issue-type">
          Type*:
        </label>
        <select
          id="issue-type"
          className={styles.select}
          value={typeId}
          onChange={(e) => setTypeId(e.target.value)}
        >
          {meta.types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        {fieldErrors.typeId && <span className={styles.fieldError}>{fieldErrors.typeId}</span>}

        <label className={styles.label} htmlFor="issue-priority">
          Priority*:
        </label>
        <select
          id="issue-priority"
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
        <div className={styles.readonly}>Initial status (assigned automatically)</div>

        <label className={styles.label} htmlFor="issue-assignee">
          Assignee:
        </label>
        <select
          id="issue-assignee"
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

        <label className={styles.label} htmlFor="issue-start">
          Start Date:
        </label>
        <input
          id="issue-start"
          className={styles.input}
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />

        <label className={styles.label} htmlFor="issue-due">
          Due Date:
        </label>
        <input
          id="issue-due"
          className={styles.input}
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
        {fieldErrors.dueDate && <span className={styles.fieldError}>{fieldErrors.dueDate}</span>}
      </div>

      <div className={styles.section}>
        <label className={styles.sectionTitle} htmlFor="issue-description">
          Description (Rich Text):
        </label>
        <RichTextEditor
          id="issue-description"
          value={description}
          onChange={setDescription}
          placeholder="Describe the issue..."
        />
      </div>

      {error && (
        <div className={styles.errorBox} role="alert">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className={styles.actions}>
        <button type="button" className={styles.btn} onClick={() => navigate(-1)} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className={styles.primaryBtn} disabled={submitting}>
          {submitting ? 'Creating...' : 'Create Issue'}
        </button>
      </div>
    </form>
  );
}