import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import Wordmark from '@/components/common/Wordmark';
import ThemeToggle from '@/components/layout/ThemeToggle';
import ProfileMenu from '@/components/layout/ProfileMenu';

const DashboardShell = ({
  navItems,
  headerAction = null,
  profileTo = null,
  profilePrefetch = null,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const barLinkClass = ({ isActive }) =>
    `shrink-0 rounded-full border px-4 py-2 text-sm transition-colors ${
      isActive
        ? 'border-primary bg-primary font-medium text-primary-foreground'
        : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground'
    }`;

  const drawerLinkClass = ({ isActive }) =>
    `rounded-lg px-4 py-3 text-sm transition-colors ${
      isActive
        ? 'bg-primary font-medium text-primary-foreground'
        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
    }`;

  const links = (drawer = false) =>
    navItems.map(item => (
      <NavLink
        key={item.to}
        to={item.to}
        className={drawer ? drawerLinkClass : barLinkClass}
        onPointerEnter={item.prefetch}
        onPointerDown={drawer ? item.prefetch : undefined}
        onFocus={item.prefetch}
        onClick={drawer ? () => setMenuOpen(false) : undefined}
      >
        {item.label}
      </NavLink>
    ));

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-2">
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="ghost"
                    className="size-9 rounded-lg p-0 md:hidden"
                    aria-label="Open menu"
                  />
                }
              >
                <Menu className="size-5" aria-hidden="true" />
              </SheetTrigger>

              <SheetContent side="left" className="w-72">
                <SheetHeader>
                  <SheetTitle>
                    <Wordmark size="sm" />
                  </SheetTitle>
                </SheetHeader>

                <nav className="grid gap-1 px-4 pb-4">{links(true)}</nav>
              </SheetContent>
            </Sheet>

            <Wordmark size="sm" />
          </div>

          <nav className="hidden items-center gap-1.5 md:flex">{links()}</nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <ThemeToggle />
            {headerAction}
            <ProfileMenu profileTo={profileTo} profilePrefetch={profilePrefetch} />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-5 py-8 md:px-8">
        <Outlet />
      </main>
    </div>
  );
};

export default DashboardShell;
