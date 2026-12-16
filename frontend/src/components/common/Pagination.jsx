import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';

/** Offered in the per-page menu. 100 is the most the backend will return. */
const PAGE_SIZES = [10, 20, 50, 100];

/**
 * Page controls shared by every paginated list.
 *
 * `pagination` is the meta object the backend sends back - page, totalPages,
 * total - so a server-paged list can hand its response straight in. The
 * appointments history builds the same shape from an array it already holds,
 * which is why this component never fetches anything itself.
 *
 * The per-page menu only appears when a page passes onPageSizeChange. A list
 * that is paged in the browser has no limit to change, so it gets the arrows
 * alone rather than a control that does nothing.
 */
const Pagination = ({ pagination, onChange, pageSize, onPageSizeChange, loading = false }) => {
  if (!pagination || pagination.totalPages <= 1) return null;

  const { page, totalPages } = pagination;

  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
      {onPageSizeChange ? (
        <Select
          value={String(pageSize)}
          onValueChange={value => onPageSizeChange(Number(value))}
          disabled={loading}
        >
          {/*
            The label is written out here instead of using SelectValue, which
            renders the raw value ("10") rather than the item's text.

            The height has to be set through the size variant: the trigger's own
            height is data-[size=default]:h-8, and a plain h-10 does not merge
            with it - the two have different modifiers, so both survive and the
            variant wins on specificity.
          */}
          <SelectTrigger className="w-36 rounded-[10px] data-[size=default]:h-10">
            {pageSize} per page
          </SelectTrigger>
          <SelectContent>
            {PAGE_SIZES.map(size => (
              <SelectItem key={size} value={String(size)}>
                {size} per page
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        // keeps the arrows on the right when there is no menu to balance them
        <span />
      )}

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          className="size-10 rounded-[10px]"
          aria-label="Previous page"
          disabled={page <= 1 || loading}
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </Button>

        <p className="min-w-24 text-center text-sm text-muted-foreground">
          Page {page} of {totalPages}
        </p>

        <Button
          variant="outline"
          size="icon"
          className="size-10 rounded-[10px]"
          aria-label="Next page"
          disabled={page >= totalPages || loading}
          onClick={() => onChange(page + 1)}
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
};

export default Pagination;
