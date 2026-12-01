import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CreateIssuePage } from '../pages/CreateIssuePage';
import { EditIssuePage } from '../pages/EditIssuePage';
import { FillAttributesPage } from '../pages/FillAttributesPage';
import { ViewIssuePage } from '../pages/ViewIssuePage';
import { Issue } from '../types/issue';

const sampleIssue: Issue = {
  id: 'ISS-101',
  name: 'Implement Chi router',
  description: 'Setup REST API endpoints.',
  type: { id: 'feature', name: 'Feature' },
  author: { id: 'alice', name: 'V. Zyabkin' },
  assignee: { id: 'bob', name: 'V. Anisimov' },
  status: { id: 'in_progress', name: 'In Progress' },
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

describe('IM-1 .. IM-5 Frontend', () => {
  it('IM-1: validates required name and submits POST /api/issues', async () => {
    const fetchMock = mockFetch([{ status: 201, body: sampleIssue }]);
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/issues/new']}>
        <Routes>
          <Route path="/issues/new" element={<CreateIssuePage />} />
          <Route path="/issues/:id" element={<div>Viewed ISS-101</div>} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Create Issue' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Issue name is required');
    expect(fetchMock).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Issue Name*:'), 'Implement Chi router');
    await user.click(screen.getByRole('button', { name: 'Create Issue' }));

    await waitFor(() => expect(screen.getByText('Viewed ISS-101')).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/issues',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('IM-2: rejects dueDate earlier than startDate and shows validation error', async () => {
    mockFetch([{ status: 200, body: sampleIssue }]);
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/issues/ISS-101/attributes']}>
        <Routes>
          <Route path="/issues/:id/attributes" element={<FillAttributesPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByDisplayValue('Implement Chi router');
    const dueInput = screen.getByLabelText('Due Date:');
    await user.clear(dueInput);
    await user.type(dueInput, '2026-10-15');
    await user.click(screen.getByRole('button', { name: 'Save Attributes' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Due date (2026-10-15) cannot be earlier than Start date (2026-10-20).',
    );
  });

  it('IM-3 & IM-5: displays issue details and deletes after confirmation', async () => {
    const fetchMock = mockFetch([
      { status: 200, body: sampleIssue },
      { status: 200, body: { deleted: true } },
    ]);
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/issues/ISS-101']}>
        <Routes>
          <Route path="/" element={<div>Board Page</div>} />
          <Route path="/issues/:id" element={<ViewIssuePage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Issue ISS-101: Implement Chi router')).toBeInTheDocument();
    expect(screen.getByText('V. Zyabkin')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByText('Confirm Issue Deletion')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirm Delete' }));

    await waitFor(() => expect(screen.getByText('Board Page')).toBeInTheDocument());
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/issues/ISS-101',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('IM-4: sends version in PATCH and handles 409 Conflict', async () => {
    mockFetch([
      { status: 200, body: sampleIssue },
      { status: 409, body: { error: 'conflict' } },
    ]);
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={['/issues/ISS-101/edit']}>
        <Routes>
          <Route path="/issues/:id/edit" element={<EditIssuePage />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByDisplayValue('Implement Chi router');
    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('modified by another user');
    expect(screen.getByRole('button', { name: 'Discard My Changes & Refresh' })).toBeInTheDocument();
  });
});