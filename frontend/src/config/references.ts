import { Ref } from '../types/issue';

export const ISSUE_TYPES: Ref[] = [
  { id: 'feature', name: 'Feature' },
  { id: 'bug', name: 'Bug' },
  { id: 'task', name: 'Task' },
];

export const PRIORITIES: Ref[] = [
  { id: 'low', name: 'Low' },
  { id: 'medium', name: 'Medium' },
  { id: 'high', name: 'High' },
  { id: 'critical', name: 'Critical' },
];

export const STATUSES: Ref[] = [
  { id: 'open', name: 'Open' },
  { id: 'in_progress', name: 'In Progress' },
  { id: 'code_review', name: 'Code Review' },
  { id: 'done', name: 'Done' },
];

export const USERS: Ref[] = [
  { id: 'alice', name: 'V. Zyabkin' },
  { id: 'bob', name: 'V. Anisimov' },
  { id: 'carol', name: 'M. Tokarev' },
];