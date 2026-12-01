import { Ref } from './issue';

export type Permission =
  | 'CREATE_ISSUE'
  | 'VIEW_ISSUE'
  | 'EDIT_ISSUE'
  | 'DELETE_ISSUE'
  | 'MANAGE_ROLES'
  | 'CONFIGURE_LIFECYCLE'
  | 'MANAGE_SPRINTS';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Ref;
  permissions: Permission[];
}

export interface SessionResponse {
  token: string;
  user: User;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}
