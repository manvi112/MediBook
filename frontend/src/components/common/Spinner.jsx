/** Small loading indicator. `fullScreen` centres it on a page of its own. */
const Spinner = ({ fullScreen = false, label = 'Loading' }) => {
  const spinner = (
    <div className="flex flex-col items-center gap-2">
      <div className="h-6 w-6 animate-spin rounded-full border-[3px] border-emerald-100 border-t-emerald-600" />
      <span className="text-xs text-emerald-700">{label}</span>
    </div>
  );

  if (!fullScreen) return spinner;

  return <div className="flex min-h-screen items-center justify-center">{spinner}</div>;
};

export default Spinner;
