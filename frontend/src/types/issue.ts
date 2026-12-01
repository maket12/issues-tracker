export interface Ref {
  id: string;
  name: string;
}

export interface Issue {
  id: string;
  name: string;
  description: string | null;
  type: Ref;
  author: Ref;
  assignee: Ref | null;
  status: Ref;
  priority: Ref;
  startDate: string; // YYYY-MM-DD
  dueDate: string | null; // YYYY-MM-DD
  version: string;
}

export interface CreateIssuePayload {
  name: string;
  typeId: string;
  description: string | null;
}

export interface FillAttributesPayload {
  name: string;
  typeId: string;
  description: string | null;
  assigneeId: string | null;
  priorityId: string;
  startDate: string;
  dueDate: string | null;
}

export interface EditIssuePayload extends FillAttributesPayload {
  version: string;
}

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;

  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}