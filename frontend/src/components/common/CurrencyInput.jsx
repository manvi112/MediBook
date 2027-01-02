import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';

const CurrencyInput = ({ id, name, value, onChange, error, ...inputProps }) => (
  <div
    className={`flex h-11 w-full items-center rounded-lg border bg-background transition-colors focus-within:ring-3 ${
      error
        ? 'border-destructive focus-within:ring-destructive/20'
        : 'border-input focus-within:border-ring focus-within:ring-ring/40'
    }`}
  >
    <Select value="INR">
      <SelectTrigger
        aria-label="Currency"
        className="h-full rounded-l-lg rounded-r-none border-0 bg-transparent pl-3 focus-visible:ring-0 dark:bg-transparent data-[size=default]:h-full"
      >
        ₹ INR
      </SelectTrigger>
      {/* opens below the box, lined up with its left edge, and as wide as its
          text needs (by default it would sit on top of the box, squeezed to
          the width of the small "₹ INR" button) */}
      <SelectContent alignItemWithTrigger={false} align="start" className="w-max min-w-48">
        <SelectItem value="INR">₹ Indian rupee (INR)</SelectItem>
      </SelectContent>
    </Select>

    <span aria-hidden="true" className="h-5 w-px bg-border" />

    <input
      id={id ?? name}
      name={name}
      type="number"
      inputMode="decimal"
      value={value}
      onChange={onChange}
      aria-invalid={error ? true : undefined}
      className="h-full min-w-0 flex-1 rounded-r-lg bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground/70"
      {...inputProps}
    />
  </div>
);

export default CurrencyInput;
