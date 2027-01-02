import { Check } from 'lucide-react';
const Stepper = ({ steps, current }) => {
  const count = steps.length;
  const edge = `${50 / count}%`;
  const filled = count > 1 ? ((current - 1) / (count - 1)) * (100 - 100 / count) : 0;

  return (
    <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
      <span aria-hidden="true" className="absolute top-[1.125rem] h-0.5 rounded-full bg-border"
        style={{ left: edge, right: edge }} />
      <span aria-hidden="true"
        className="absolute top-[1.125rem] h-0.5 rounded-full bg-primary transition-[width] duration-500 ease-out motion-reduce:transition-none"
        style={{ left: edge, width: `${filled}%` }} />

      {steps.map((step, index) => {
        const n = index + 1;
        const done = n < current;
        const active = n === current;

        return (
          <li key={step.title} aria-current={active ? 'step' : undefined}
            className="relative flex flex-col items-center px-1 text-center">
            <span
              className={`relative z-10 flex size-9 items-center justify-center rounded-full border text-sm font-semibold transition-all duration-300 motion-reduce:transition-none ${
                active
                  ? 'scale-110 border-primary bg-primary text-primary-foreground shadow-md ring-4 ring-primary/20'
                  : done
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-popover text-muted-foreground'
              }`}
            >
              {done ? (
                <Check key="done" className="size-4 animate-in zoom-in-50 duration-300" aria-hidden="true" />
              ) : (
                <span key="number" className="animate-in fade-in-0 duration-300">{n}</span>
              )}
            </span>
            <span className={`mt-2.5 text-sm font-medium transition-colors duration-300 ${
              active || done ? 'text-foreground' : 'text-muted-foreground'
            }`}>
              {step.title}
            </span>
            {step.detail && (
              <span className="hidden text-xs text-muted-foreground sm:block">{step.detail}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
};

export default Stepper;
