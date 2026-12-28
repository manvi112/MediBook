const KEY = 'medibook.sessionEnded';

export const markSessionEnded = (notice, from) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ notice, from }));
  } catch {
    // the redirect still happens; the login page just shows no reason
  }
};

/** What was stored, or null. Reading leaves it in place - see clearSessionEnded. */
export const readSessionEnded = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
};

export const clearSessionEnded = () => {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // nothing to clean up if storage is unavailable
  }
};
