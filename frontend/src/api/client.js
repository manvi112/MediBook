import axios from 'axios';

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

    const normalised = new Error(message);
    normalised.status = error.response?.status;

    normalised.fieldErrors = data?.errors ?? null;

    return Promise.reject(normalised);
  }
);

export default api;
