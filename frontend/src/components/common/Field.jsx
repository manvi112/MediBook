
export const inputClass =
  'h-11 w-full rounded-lg border border-input bg-background px-4 text-sm outline-none ' +
  'transition-colors placeholder:text-muted-foreground/70 focus-visible:border-ring ' +
  'focus-visible:ring-3 focus-visible:ring-ring/40';

const Field = ({ label, name, error, hint, children, ...inputProps }) => (
  <div className="mb-4">
    <label htmlFor={name} className="mb-1.5 block text-sm font-medium">
      {label}
    </label>

    {children ?? (
      <input
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        className={`h-11 w-full rounded-lg border bg-background px-4 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus-visible:ring-3 ${
          error
            ? 'border-destructive focus-visible:ring-destructive/20'
            : 'border-input focus-visible:border-ring focus-visible:ring-ring/40'
        }`}
        {...inputProps}
      />
    )}

    {hint && !error && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
    {error && <p className="mt-1.5 text-xs text-destructive">{error}</p>}
  </div>
);

export default Field;
