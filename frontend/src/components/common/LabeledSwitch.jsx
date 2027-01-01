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
    className="group relative inline-flex h-7 w-16 shrink-0 items-center rounded-md border border-transparent transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:bg-primary data-unchecked:bg-muted-foreground/40 data-disabled:cursor-not-allowed data-disabled:opacity-60"
    {...props}
  >
    {/* the word sits on the side the thumb is NOT on */}
    <span
      aria-hidden="true"
      className="pointer-events-none absolute left-2.5 text-[11px] font-semibold text-primary-foreground opacity-0 transition-opacity group-data-checked:opacity-100"
    >
      {onLabel}
    </span>
    <span
      aria-hidden="true"
      className="pointer-events-none absolute right-2.5 text-[11px] font-semibold text-foreground opacity-0 transition-opacity group-data-unchecked:opacity-100"
    >
      {offLabel}
    </span>

    {/* 64px track minus its 2px border = 62px inside; a 20px thumb 4px from
        either edge moves from 4px to 38px (2.375rem) */}
    <SwitchPrimitive.Thumb className="pointer-events-none block size-5 translate-x-1 rounded-[4px] bg-background shadow-sm transition-transform data-checked:translate-x-[2.375rem]" />
  </SwitchPrimitive.Root>
);

export default LabeledSwitch;
