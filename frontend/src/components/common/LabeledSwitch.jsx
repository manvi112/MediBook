import { Switch as SwitchPrimitive } from '@base-ui/react/switch';

/**
 * A switch with its state written on the track: "On" beside the thumb when it
 * is on, "Off" when it is off, so its meaning is clear without reading the
 * description next to it.
 *
 * shadcn's Switch has no room for text, so this is built on the same Base UI
 * primitive shadcn's Switch uses (keyboard, focus and screen-reader behaviour
 * all come from it), just with a wider track.
 *
 * Base UI marks the root with data-checked / data-unchecked; the text and the
 * thumb read those through the group-data-* classes.
 */
const LabeledSwitch = ({ checked, onCheckedChange, disabled = false, onLabel = 'On', offLabel = 'Off', ...props }) => (
  <SwitchPrimitive.Root
    checked={checked}
    onCheckedChange={onCheckedChange}
    disabled={disabled}
    className="group relative inline-flex h-7 w-14 shrink-0 items-center rounded-full border border-transparent transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:bg-primary data-unchecked:border-border data-unchecked:bg-muted data-unchecked:shadow-inner data-disabled:cursor-not-allowed data-disabled:opacity-60"
    {...props}
  >
    {/* the word sits on the side the thumb is NOT on */}
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 left-0 flex w-[calc(100%-1.625rem)] items-center justify-center text-[10px] font-semibold text-primary-foreground opacity-0 transition-opacity group-data-checked:opacity-100"
    >
      {onLabel}
    </span>
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 right-0 flex w-[calc(100%-1.625rem)] items-center justify-center text-[10px] font-semibold text-muted-foreground opacity-0 transition-opacity group-data-unchecked:opacity-100"
    >
      {offLabel}
    </span>

    <SwitchPrimitive.Thumb className="pointer-events-none block size-6 translate-x-px rounded-full border border-black/10 bg-white shadow-md transition-transform data-checked:translate-x-[29px]" />
  </SwitchPrimitive.Root>
);

export default LabeledSwitch;
