import { Button } from '@/components/ui/button';

const Pagination = ({ pagination, onChange, loading = false }) => {
  if (!pagination || pagination.totalPages <= 1) return null;

  const { page, totalPages, total } = pagination;

  return (
    <div className="mt-6 flex items-center justify-between gap-4">
      <p className="text-sm text-muted-foreground">
        Page {page} of {totalPages} &middot; {total} in total
      </p>

      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          className="h-9 rounded-lg px-4 text-sm"
          disabled={page <= 1 || loading}
          onClick={() => onChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          className="h-9 rounded-lg px-4 text-sm"
          disabled={page >= totalPages || loading}
          onClick={() => onChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
};

export default Pagination;
