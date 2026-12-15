import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import Wordmark from '@/components/common/Wordmark';
import ThemeToggle from '@/components/layout/ThemeToggle';
import { useAuth } from '@/context/useAuth';


const DashboardShell = ({
  navItems,
  sidebarFooter = null,
  profileTo = null,
  profilePrefetch = null,
}) => {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const linkClass = ({ isActive }) =>
    `block rounded-lg px-4 py-2.5 text-sm transition-colors ${
      isActive
        ? 'bg-primary/25 font-semibold text-foreground'
        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
    }`;

  const profileContent = (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
        {user?.name?.charAt(0)?.toUpperCase() ?? '?'}
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{user?.name}</p>
        <p className="truncate text-xs capitalize text-muted-foreground">{user?.role}</p>
      </div>
    </>
  );

  const profile = profileTo ? (
    <NavLink
      to={profileTo}
      onPointerEnter={profilePrefetch}
      onFocus={profilePrefetch}
      onClick={() => setMenuOpen(false)}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
          isActive ? 'border-primary bg-primary/20' : 'border-border hover:bg-muted'
        }`
      }
    >
      {profileContent}
    </NavLink>
  ) : (
    <div className="flex items-center gap-3 rounded-xl border border-border px-3.5 py-3">
      {profileContent}
    </div>
  );

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="flex h-16 items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              className="h-9 w-9 rounded-lg p-0 md:hidden"
              aria-expanded={menuOpen}
              aria-label="Toggle navigation"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <svg viewBox="0 0 20 20" className="size-5" fill="none" aria-hidden="true">
                <path
                  d={menuOpen ? 'M5 5l10 10M15 5L5 15' : 'M3 6h14M3 10h14M3 14h14'}
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </Button>

            <Wordmark size="sm" />
          </div>

          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            <Button variant="outline" className="h-9 rounded-lg px-4" onClick={logout}>
              Log out
            </Button>
          </div>
        </div>
      </header>

      <div className="flex">
        <aside className="sticky top-16 hidden h-[calc(100svh-4rem)] w-60 shrink-0 flex-col border-r border-border px-4 py-6 md:flex">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={linkClass}
                onPointerEnter={item.prefetch}
                onFocus={item.prefetch}
              >
                <span className="flex items-center justify-between gap-2">
                  {item.label}
                  {item.badge > 0 && (
                    <span className="flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-semibold text-primary-foreground">
                      {item.badge > 9 ? '9+' : item.badge}
                    </span>
                  )}
                </span>
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto grid gap-2">
            {sidebarFooter}
            {profile}
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-5 py-8 md:px-8">
          <div className="mx-auto w-full max-w-6xl">
            {menuOpen && (
            <div className="mb-6 flex flex-col gap-1 rounded-xl border border-border p-3 md:hidden">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={linkClass}
                  onPointerDown={item.prefetch}
                  onClick={() => setMenuOpen(false)}
                >
                  <span className="flex items-center justify-between gap-2">
                    {item.label}
                    {item.badge > 0 && (
                      <span className="flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-semibold text-primary-foreground">
                        {item.badge > 9 ? '9+' : item.badge}
                      </span>
                    )}
                  </span>
                </NavLink>
              ))}
              <div className="mt-2 grid gap-2">
                {sidebarFooter}
                {profile}
              </div>
            </div>
          )}

            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardShell;
