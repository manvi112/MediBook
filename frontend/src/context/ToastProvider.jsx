import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ToastContext } from './ToastContext';

const SHOW_FOR = 3500;

export const ToastProvider = ({ children }) => {
  const [toast, setToast] = useState(null); // { id, message, tone }
  const timer = useRef(null);

  const dismiss = useCallback(() => {
    clearTimeout(timer.current);
    setToast(null);
  }, []);

  const show = useCallback((message, tone = 'success') => {
    clearTimeout(timer.current);
    // a new id each time, so the same message twice still replays the animation
    setToast({ id: Date.now(), message, tone });
    timer.current = setTimeout(() => setToast(null), SHOW_FOR);
  }, []);

  // never leave a timer running after the app unmounts
  useEffect(() => () => clearTimeout(timer.current), []);

  const value = useMemo(
    () => ({
      toast,
      dismiss,
      show,
      success: (message) => show(message, 'success'),
      error: (message) => show(message, 'error'),
    }),
    [toast, dismiss, show],
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
};
