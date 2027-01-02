const PageHeader = ({ title, subtitle, action, className = 'mb-8' }) => (
  <header className={`flex flex-wrap items-start justify-between gap-4 ${className}`}>
    <div className="min-w-0">
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
    </div>

    {action && <div className="shrink-0">{action}</div>}
  </header>
);

export default PageHeader;
