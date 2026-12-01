import { LoginPayload, RegisterPayload, SessionResponse, User } from '../types/auth';
import { Ref } from '../types/issue';
import { request } from './client';

// MA-1: Register
export function registerUser(payload: RegisterPayload): Promise<User> {
  return request<User>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: payload.name,
      email: payload.email,
      password: payload.password,
    }),
  });
}

// MA-2: Log in
export function loginUser(payload: LoginPayload): Promise<SessionResponse> {
  return request<SessionResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: payload.email,
      password: payload.password,
    }),
  });
}

// MA-2: Log out
export function logoutUser(): Promise<{ loggedOut: boolean }> {
  return request<{ loggedOut: boolean }>('/api/auth/logout', {
    method: 'POST',
  });
}

// MA-2 / MA-4: Current authenticated user and permissions
export function getCurrentUser(): Promise<User> {
  return request<User>('/api/auth/me', {
    method: 'GET',
  });
}

// MA-3: List users for role assignment
export function listUsers(): Promise<Ref[]> {
  return request<Ref[]>('/api/users', {
    method: 'GET',
  });
}

// MA-3: List available roles
export function listRoles(): Promise<Ref[]> {
  return request<Ref[]>('/api/roles', {
    method: 'GET',
  });
}

// MA-3: Assign role to user
export function assignUserRole(userId: string, roleId: string): Promise<User> {
  return request<User>(`/api/users/${encodeURIComponent(userId)}/role`, {
    method: 'PUT',
    body: JSON.stringify({ roleId }),
  });
}
