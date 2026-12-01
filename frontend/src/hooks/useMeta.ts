import { useEffect, useState } from 'react';
import { getAuthToken } from '../api/client';
import { ISSUE_TYPES, PRIORITIES, STATUSES, USERS } from '../config/references';
import { Ref } from '../types/issue';

export interface MetaData {
  currentUserName: string;
  types: Ref[];
  priorities: Ref[];
  statuses: Ref[];
  users: Ref[];
}

const fallbackMeta: MetaData = {
  currentUserName: 'Current User (Auto)',
  types: ISSUE_TYPES,
  priorities: PRIORITIES,
  statuses: STATUSES,
  users: USERS,
};

export function useMeta(): MetaData {
  const [meta, setMeta] = useState<MetaData>(fallbackMeta);

  useEffect(() => {
    if (import.meta.env.MODE === 'test') return;
    let active = true;
    const headers: Record<string, string> = {};
    const token = getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    fetch('/api/meta', { headers, credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setMeta({
          currentUserName: data.currentUser?.name ?? fallbackMeta.currentUserName,
          types: data.types?.length ? data.types : fallbackMeta.types,
          priorities: data.priorities?.length ? data.priorities : fallbackMeta.priorities,
          statuses: data.statuses?.length ? data.statuses : fallbackMeta.statuses,
          users: data.users?.length ? data.users : fallbackMeta.users,
        });
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  return meta;
}