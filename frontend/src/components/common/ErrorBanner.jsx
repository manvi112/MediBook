const ErrorBanner = ({ message, className = '' }) => {
  if (!message) return null;

  return (
    <p
      role="alert"
      className={`rounded-xl border border-destructive/30 bg-destructive/10 px-5 py-4 text-sm leading-relaxed text-destructive ${className}`}
    >
      {message}
    </p>
  );
};

export default ErrorBanner;
