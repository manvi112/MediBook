import axios from 'axios';
import { markSessionEnded } from '@/lib/sessionEnded';

const SIGNED_IN_AREA = /^\/(patient|doctor|admin)(\/|$)/;

let redirecting = false;

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
});

// No default Content-Type on purpose: axios picks application/json for a plain
// object and multipart/form-data with the right boundary for FormData, which the
// doctor signup needs for its certificate uploads.

// Turns every failure into a plain Error carrying the message the API actually sent
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error.response?.data;

    const message =
      data?.message ??
      (error.code === 'ERR_NETWORK'
        ? 'Cannot reach the server. Is the backend running on port 4000?'
        : error.response?.status >= 500
          ? 'Cannot reach the server. Is the backend running on port 4000?'
          : 'Something went wrong. Please try again.');

    if (
      error.response?.status === 401 &&
      !error.config?.url?.startsWith('/auth/') &&
      SIGNED_IN_AREA.test(window.location.pathname) &&
      !redirecting
    ) {
      redirecting = true;
      markSessionEnded(
        data?.message ?? 'Your session has ended. Please log in again.',
        window.location.pathname,
      );
      window.location.replace('/login');
    }

    const normalised = new Error(message);
    normalised.status = error.response?.status;

    normalised.fieldErrors = data?.errors ?? null;

    return Promise.reject(normalised);
  }
);

export default api;
