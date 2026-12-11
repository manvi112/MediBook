import { useEffect, useState } from 'react';

/**
 * Returns `value`, but only after it has stopped changing for `delay` ms.
 *
 * Search as you type means a keystroke could fire a request, and typing
 * "cardiology" would fire eleven - each one a round trip, and the earlier
 * answers arriving after the later ones. Waiting for a pause sends one request
 * for the word rather than one per letter.
 *
 * The cleanup is what makes it work: every new keystroke clears the timer the
 * previous one set, so only the last pause survives to update the value.
 */
export const useDebounced = (value, delay = 350) => {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return settled;
};
