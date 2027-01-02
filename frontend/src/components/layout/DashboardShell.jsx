import { Link, Outlet, useLocation } from 'react-router-dom';
import { Lock } from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import Wordmark from '@/components/common/Wordmark';
import ThemeToggle from '@/components/layout/ThemeToggle';
import ProfileMenu from '@/components/layout/ProfileMenu';
import ToastOutlet from '@/components/layout/ToastOutlet';

/**
 * The signed-in layout for patients, doctors and admins.
 *
 * Left: a sidebar holding only the tabs, one flat list. Each app passes its own
 * list (PatientApp, DoctorApp, AdminApp), so every role only ever sees its own
 * tabs. On a laptop it collapses to icons (the button in the top bar, the thin
 * rail on its edge, or Ctrl/Cmd+B); on a phone it slides in as a drawer.
 *
 * Top: the sidebar button on the left; theme, notifications and the profile
 * menu on the right. The profile deliberately stays out of the sidebar.
 *
 * navItems: [{ to, label, icon, prefetch?, locked? }]
 * locked: shown greyed out with a lock and not clickable (an unverified
 * doctor's tabs), with a tooltip saying why.
 */
const DashboardShell = ({
  navItems,
  headerAction = null,
  profileTo = null,
  profilePrefetch = null,
}) => (
  // tooltips show each tab's name while the sidebar is collapsed to icons
  <TooltipProvider>
    {/* 13rem (208px), narrower than shadcn's default 16rem: the tab names are
        short, so a wider sidebar only took space from the page */}
    <SidebarProvider style={{ '--sidebar-width': '13rem' }}>
      <Sidebar collapsible="icon">
        <SidebarHeader className="h-16 justify-center px-4 group-data-[collapsible=icon]:px-2">
          {/* full wordmark when open; the plus mark alone when collapsed */}
          {/* text-foreground: the sidebar's own text colour is a muted grey,
              which made the wordmark look faded */}
          <Wordmark className="text-foreground group-data-[collapsible=icon]:hidden" />
          <Link
            to="/"
            aria-label="MediBook home"
            className="hidden size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground group-data-[collapsible=icon]:flex"
          >
            <svg viewBox="0 0 12 12" className="size-3.5" fill="currentColor" aria-hidden="true">
              <rect x="4.4" y="0" width="3.2" height="12" rx="1.6" />
              <rect x="0" y="4.4" width="12" height="3.2" rx="1.6" />
            </svg>
          </Link>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <NavList items={navItems} />
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarRail />
      </Sidebar>

      <SidebarInset>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-background/85 px-4 backdrop-blur md:px-6">
          <SidebarTrigger />

          <div className="flex shrink-0 items-center gap-1.5">
            <ThemeToggle />
            {headerAction}
            <ProfileMenu profileTo={profileTo} profilePrefetch={profilePrefetch} />
          </div>

          {/* toasts appear centred on this bar's bottom line */}
          <ToastOutlet />
        </header>

        <div className="mx-auto w-full max-w-7xl px-5 py-8 md:px-8">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  </TooltipProvider>
);

// Its own component because it needs useSidebar(), which only works inside
// SidebarProvider.
const NavList = ({ items }) => {
  const { pathname } = useLocation();
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <SidebarMenu>
      {items.map(({ to, label, icon: Icon, prefetch, locked }) => (
        <SidebarMenuItem key={to}>
          {locked ? (
            <SidebarMenuButton
              aria-disabled="true"
              tooltip={{ children: 'Available once you are verified', hidden: false }}
              className="cursor-not-allowed opacity-50 hover:bg-transparent hover:text-sidebar-foreground"
            >
              {Icon && <Icon aria-hidden="true" />}
              <span>{label}</span>
              <Lock className="ml-auto" aria-hidden="true" />
            </SidebarMenuButton>
          ) : (
          <SidebarMenuButton
            // a tab stays active on its sub-pages too, e.g. Find doctors while
            // booking at /patient/doctors/:id
            isActive={pathname === to || pathname.startsWith(`${to}/`)}
            tooltip={label}
            // The selected tab is filled with the theme's green; hovering any
            // other tab shows a light tint of the same green. The extra
            // data-active:hover classes keep the selected tab fully green when
            // the pointer is over it too, instead of fading to the tint.
            className="hover:bg-primary/10 hover:text-foreground active:bg-primary/15 active:text-foreground data-active:bg-primary data-active:text-primary-foreground data-active:hover:bg-primary data-active:hover:text-primary-foreground"
            render={
              <Link
                to={to}
                onPointerEnter={prefetch}
                onFocus={prefetch}
                // on a phone the sidebar is a drawer: close it once a tab is picked
                onClick={() => isMobile && setOpenMobile(false)}
              />
            }
          >
            {Icon && <Icon aria-hidden="true" />}
            <span>{label}</span>
          </SidebarMenuButton>
          )}
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
};

export default DashboardShell;
