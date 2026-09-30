import { useEffect, useState } from 'react';
import { peek } from '../api/client';

interface State<T> {
  key: string | null;
  data: T | undefined;
  error: unknown;
}

/**
 * Loads `load()` whenever `key` changes. Answers for an old key are ignored, so a slow
 * earlier search can never overwrite a newer one. Cached answers render instantly.
 */
export function useApi<T>(key: string | null, url: string | null, load: () => Promise<T>) {
  const [state, setState] = useState<State<T>>(() => ({ key, data: url ? peek<T>(url) : undefined, error: null }));

  // Reset synchronously when the key changes (no flash of the previous profile).
  let current = state;
  if (state.key !== key) {
    current = { key, data: url ? peek<T>(url) : undefined, error: null };
    setState(current);
  }

  useEffect(() => {
    if (!key) return;
    let alive = true;
    load().then(
      (data) => alive && setState({ key, data, error: null }),
      (error) => alive && setState({ key, data: undefined, error }),
    );
    return () => {
      alive = false;
    };
    // `load` is recreated on every render; the key decides when to load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { data: current.data, error: current.error, loading: Boolean(key) && current.data === undefined && !current.error };
}
