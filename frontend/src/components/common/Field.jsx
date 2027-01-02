import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const inputClass =
  'h-11 w-full rounded-lg border border-input bg-background px-4 text-sm outline-none ' +
  'transition-colors placeholder:text-muted-foreground/70 focus-visible:border-ring ' +
  'focus-visible:ring-3 focus-visible:ring-ring/40';


const Field = ({ label, name, error, hint, hintTone, children, ...inputProps }) => {
  const [revealed, setRevealed] = useState(false);
  const isPassword = inputProps.type === 'password';

  const input = (
    <input
      id={name}
      name={name}
      aria-invalid={error ? true : undefined}
      className={`h-11 w-full rounded-lg border bg-background pl-4 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus-visible:ring-3 ${
        isPassword ? 'pr-12' : 'pr-4'
      } ${
        error
          ? 'border-destructive focus-visible:ring-destructive/20'
          : 'border-input focus-visible:border-ring focus-visible:ring-ring/40'
      }`}
      {...inputProps}
      type={isPassword && revealed ? 'text' : inputProps.type}
    />
  );

  return (
    <div className="mb-4">
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>

      {children ??
        (isPassword ? (
          <div className="relative">
            {input}

            <Button
              type="button"
              variant="ghost"
              className="absolute right-1 top-1 size-9 rounded-md p-0 text-muted-foreground hover:text-foreground"
              aria-label={revealed ? 'Hide password' : 'Show password'}
              aria-pressed={revealed}
              onClick={() => setRevealed(current => !current)}
            >
              {revealed ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </Button>
          </div>
        ) : (
          input
        ))}

      {hint && !error && (
        <p className={`mt-1.5 text-xs ${hintTone === 'danger' ? 'text-destructive' : 'text-muted-foreground'}`}>
          {hint}
        </p>
      )}
      {error && <p className="mt-1.5 text-xs text-destructive">{error}</p>}
    </div>
  );
};

export default Field;
