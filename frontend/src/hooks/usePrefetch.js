import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';

export const usePrefetch = () => {
  const queryClient = useQueryClient();

  // returns a handler, so a nav item can carry its own prefetch with it
  return useCallback(
    (options) => () => queryClient.prefetchQuery(options),
    [queryClient],
  );
};
