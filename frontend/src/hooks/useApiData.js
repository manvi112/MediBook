import { useCallback, useEffect, useState } from 'react';

export const useApiData = (fetcher, deps = []) => {
  const [state, setState] = useState({ data: null, loading: true, error: '' });

  // the fetcher is a new function on every render, so it is pinned to `deps`
  const run = useCallback(fetcher, deps);

  const load = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: '' }));

    try {
      const data = await run();
      setState({ data, loading: false, error: '' });
    } catch (err) {
      setState({ data: null, loading: false, error: err.message });
    }
  }, [run]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
};
