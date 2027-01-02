import { useEffect, useRef, useState } from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

const ClampedText = ({ text, className = '' }) => {
  const ref = useRef(null);
  const [cut, setCut] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const measure = () => setCut(el.scrollHeight > el.clientHeight + 1);
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text]);

  return (
    <Tooltip open={cut && open} onOpenChange={setOpen}>
      <TooltipTrigger
        render={
          <p
            ref={ref}
            tabIndex={cut ? 0 : undefined}
            className={`line-clamp-2 cursor-default [overflow-wrap:anywhere] outline-none ${className}`}
          />
        }
      >
        {text}
      </TooltipTrigger>
      {/* below the text, so it never covers what is above it (the doctor's name) */}
      <TooltipContent side="bottom" className="block max-w-xs leading-relaxed [overflow-wrap:anywhere]">
        {text}
      </TooltipContent>
    </Tooltip>
  );
};

export default ClampedText;
