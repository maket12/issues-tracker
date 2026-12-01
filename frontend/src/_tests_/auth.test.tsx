import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Navbar } from '../components/Navbar';
import { PermissionGuard } from '../components/PermissionGuard';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { RolesPage } from '../pages/RolesPage';
import { ViewIssuePage } from '../pages/ViewIssuePage';
import { User } from '../types/auth';
import { Issue } from '../types/issue';

const regularUser: User = {
  id: 'u-1',
  name: 'Alice',
  email: 'alice@example.com',
  role: { id: 'user', name: 'User' },
  permissions: ['VIEW_ISSUE'],
};

const adminUser: User = {
  id: 'u-admin',
  name: 'Admin',
  email: 'admin@example.com',
  role: { id: 'admin', name: 'Authorized User' },
  permissions: ['CREATE_ISSUE', 'VIEW_ISSUE', 'EDIT_ISSUE', 'DELETE_ISSUE', 'MANAGE_ROLES'],
};

const sampleIssue: Issue = {
  id: 'ISS-101',
  name: 'Implement Chi router',
  description: 'Setup REST API endpoints.',
  type: { id: 'feature', name: 'Feature' },
  author: { id: 'u-1', name: 'Alice' },
  assignee: { id: 'u-2', name: 'Bob' },
  status: { id: 'open', name: 'Open' },
  priority: { id: 'high', name: 'High' },
  startDate: '2026-10-20',
  dueDate: '2026-10-23',
  version: 'v1',
};

function mockFetch(responses: Array<{ status: number; body: unknown }>) {
  const queue = [...responses];
  const fn = vi.fn(async () => {
    const next = queue.shift() ?? { status: 200, body: {} };
    return {
      ok: next.status >= 200 && next.status < 300,
      status: next.status,
      text: async () => JSON.stringify(next.body),
    } as Response;
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('MA-1 .. MA-5 Frontend', () => {
  it('MA-1: validates registration form, submits POST /api/auth/register, and redirects to login', async () => {
    const fetchMock = mockFetch([{ status: 201, body: regularUser }]);
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider initialUser={null}>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Register' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Please fix the validation errors below.');
    expect(fetchMock).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Name*:'), 'Alice');
    await user.type(screen.getByLabelText('E-mail*:'), 'alice@example.com');
    await user.type(screen.getByLabelText('Password*:'), 'Secret123');
    await user.type(screen.getByLabelText('Confirm Password*:'), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Register' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Account created for Alice');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/register',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('MA-1: shows 409 Conflict when email is already taken', async () => {
    mockFetch([{ status: 409, body: { error: 'a user with this e-mail already exists' } }]);
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider initialUser={null}>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('Name*:'), 'Alice');
    await user.type(screen.getByLabelText('E-mail*:'), 'alice@example.com');
    await user.type(screen.getByLabelText('Password*:'), 'Secret123');
    await user.type(screen.getByLabelText('Confirm Password*:'), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Register' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'a user with this e-mail already exists',
    );
  });

  it('MA-2: logs in via POST /api/auth/login, shows user in Navbar, and logs out', async () => {
    const fetchMock = mockFetch([
      { status: 200, body: { token: 'tok-1', user: adminUser } },
      { status: 200, body: { loggedOut: true } },
    ]);
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider initialUser={null}>
          <Navbar />
          <Routes>
            <Route path="/" element={<div>Home Page</div>} />
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('E-mail*:'), 'admin@example.com');
    await user.type(screen.getByLabelText('Password*:'), 'Admin123');
    await user.click(screen.getByRole('button', { name: 'Log In' }));

    expect(await screen.findByText('Home Page')).toBeInTheDocument();
    expect(screen.getByTestId('nav-user')).toHaveTextContent('Admin (Authorized User)');

    await user.click(screen.getByRole('button', { name: 'Log Out' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Log In (MA-2)' })).toBeInTheDocument());
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/auth/logout',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('MA-2: shows error alert on 401 invalid credentials', async () => {
    mockFetch([{ status: 401, body: { error: 'invalid e-mail or password' } }]);
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider initialUser={null}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('E-mail*:'), 'bad@example.com');
    await user.type(screen.getByLabelText('Password*:'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Log In' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('invalid e-mail or password');
  });

  it('MA-3: allows admin with MANAGE_ROLES to assign a role via PUT /api/users/{id}/role', async () => {
    const fetchMock = mockFetch([
      {
        status: 200,
        body: [
          { id: 'u-1', name: 'Alice' },
          { id: 'u-2', name: 'Bob' },
        ],
      },
      {
        status: 200,
        body: [
          { id: 'user', name: 'User' },
          { id: 'qa', name: 'QA Role' },
        ],
      },
      {
        status: 200,
        body: { ...regularUser, role: { id: 'qa', name: 'QA Role' } },
      },
    ]);
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/roles']}>
        <AuthProvider initialUser={adminUser}>
          <Routes>
            <Route path="/roles" element={<RolesPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: 'Assign Role to User (MA-3)' });
    await user.selectOptions(screen.getByLabelText('New Role*:'), 'qa');
    await user.click(screen.getByRole('button', { name: 'Assign Role' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Role "QA Role" assigned to Alice.');
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/users/u-1/role',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ roleId: 'qa' }),
      }),
    );
  });

  it('MA-4: blocks unauthorized access and hides restricted issue actions', async () => {
    mockFetch([{ status: 200, body: sampleIssue }]);

    render(
      <MemoryRouter initialEntries={['/issues/new']}>
        <AuthProvider initialUser={regularUser}>
          <Routes>
            <Route
              path="/issues/new"
              element={
                <PermissionGuard permission="CREATE_ISSUE">
                  <div>Create Page</div>
                </PermissionGuard>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Access denied: CREATE_ISSUE permission is required.',
    );

    render(
      <MemoryRouter initialEntries={['/issues/ISS-101']}>
        <AuthProvider initialUser={regularUser}>
          <Routes>
            <Route
              path="/issues/:id"
              element={
                <PermissionGuard permission="VIEW_ISSUE">
                  <ViewIssuePage />
                </PermissionGuard>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Issue ISS-101: Implement Chi router')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });

  it('MA-5: sends version on status change and offers Reload Issue on 409 Conflict', async () => {
    const fetchMock = mockFetch([
      { status: 200, body: sampleIssue },
      { status: 409, body: { error: 'conflict' } },
      { status: 200, body: { ...sampleIssue, version: 'v2' } },
    ]);
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/issues/ISS-101']}>
        <AuthProvider initialUser={adminUser}>
          <Routes>
            <Route path="/issues/:id" element={<ViewIssuePage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );

    await screen.findByText('Issue ISS-101: Implement Chi router');
    await user.selectOptions(screen.getByLabelText('Status'), 'in_progress');
    await user.click(screen.getByRole('button', { name: 'Apply New Status' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('modified by another user');
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/issues/ISS-101/status',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ statusId: 'in_progress', version: 'v1' }),
      }),
    );

    await user.click(screen.getByRole('button', { name: 'Reload Issue' }));
    expect(await screen.findByText('v2')).toBeInTheDocument();
  });
});
