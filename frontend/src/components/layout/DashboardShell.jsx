import { NavLink, Outlet } from 'react-router-dom';
import Wordmark from '@/components/common/Wordmark';
import ThemeToggle from '@/components/layout/ThemeToggle';
import ProfileMenu from '@/components/layout/ProfileMenu';

const DashboardShell = ({
  navItems,
  headerAction = null,
  profileTo = null,
  profilePrefetch = null,
}) => {
  const linkClass = ({ isActive }) =>
    `shrink-0 rounded-full border px-4 py-2 text-sm transition-colors ${
      isActive
        ? 'border-primary bg-primary font-medium text-primary-foreground'
        : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground'
    }`;

  const links = (onActivate) =>
    navItems.map(item => (
      <NavLink
        key={item.to}
        to={item.to}
        className={linkClass}
        onPointerEnter={item.prefetch}
        onPointerDown={onActivate ? item.prefetch : undefined}
        onFocus={item.prefetch}
      >
        {item.label}
      </NavLink>
    ));

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-5">
          <Wordmark size="sm" />

          <nav className="hidden items-center gap-1.5 md:flex">{links(false)}</nav>

          <div className="flex items-center gap-1.5 justify-self-end">
            <ThemeToggle />
            {headerAction}
            <ProfileMenu profileTo={profileTo} profilePrefetch={profilePrefetch} />
          </div>
        </div>

        <nav className="flex gap-1.5 overflow-x-auto px-5 pb-3 md:hidden">{links(true)}</nav>
      </header>

      <main className="mx-auto w-full max-w-7xl px-5 py-8 md:px-8">
        <Outlet />
      </main>
    </div>
  );
};

export default DashboardShell;
