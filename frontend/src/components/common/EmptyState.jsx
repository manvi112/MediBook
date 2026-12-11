const EmptyState = ({ title, body, action }) => (
  <div className="rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
    <p className="font-semibold">{title}</p>
    {body && (
      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
        {body}
      </p>
    )}
    {action && <div className="mt-6 flex justify-center">{action}</div>}
  </div>
);

export default EmptyState;
