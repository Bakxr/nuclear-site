import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

let emitSession;
let rows;
const session = (token) => ({ access_token: token, user: { id: 'user-1', email: 'person@example.com' } });

const client = {
  auth: {
    getSession: async () => ({ data: { session: session('a') } }),
    onAuthStateChange: (callback) => {
      emitSession = (next) => callback('SIGNED_IN', next);
      return { data: { subscription: { unsubscribe: () => {} } } };
    },
  },
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => rows() }) }) }),
};

vi.mock('../../lib/supabaseClient.js', () => ({
  isBrowserSupabaseConfigured: true,
  loadBrowserSupabaseClient: async () => client,
  useBrowserSupabaseClient: () => client,
}));

const { AccessProvider, useTerminalAccess } = await import('./context.jsx');

const seen = [];
let access;
function Probe() {
  access = useTerminalAccess();
  seen.push(access.accessState);
  return <p>{access.accessState}</p>;
}

describe('AccessProvider', () => {
  afterEach(cleanup);

  it('counts only the first membership lookup as loading', async () => {
    rows = async () => ({ data: { terminal_access: true }, error: null });
    render(<AccessProvider><Probe /></AccessProvider>);
    await screen.findByText('active');
    seen.length = 0;

    // A refreshed token (or refocused tab) and an explicit refresh re-read quietly.
    await act(async () => { emitSession(session('b')); });
    await act(async () => { await access.refreshMembership(); });
    expect(new Set(seen)).toEqual(new Set(['active']));

    // A re-read still picks up lost access, and signing out clears it.
    rows = async () => ({ data: { terminal_access: false }, error: null });
    await act(async () => { emitSession(session('c')); });
    await waitFor(() => expect(screen.getByText('inactive')).toBeInTheDocument());
    await act(async () => { emitSession(null); });
    expect(screen.getByText('logged_out')).toBeInTheDocument();
  });
});
