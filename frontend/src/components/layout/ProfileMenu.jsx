import { Link } from 'react-router-dom';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/context/useAuth';

const ProfileMenu = ({ profileTo = null, profilePrefetch = null }) => {
  const { user, logout } = useAuth();

  const initial = user?.name?.charAt(0)?.toUpperCase() ?? '?';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        aria-label="Account menu"
      >
        <Avatar className="size-9">
          {/* no photo anywhere in the app, so the fallback is the only state */}
          <AvatarFallback className="bg-accent text-sm font-semibold text-accent-foreground">
            {initial}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <p className="truncate text-sm font-medium text-foreground">{user?.name}</p>
            <p className="truncate text-xs font-normal capitalize text-muted-foreground">
              {user?.role}
            </p>
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        {profileTo && (
          <DropdownMenuItem
            render={
              <Link to={profileTo} onPointerEnter={profilePrefetch} onFocus={profilePrefetch} />
            }
          >
            Profile
          </DropdownMenuItem>
        )}

        {user?.role && (
          <DropdownMenuItem render={<Link to={`/${user.role}/change-password`} />}>
            Change password
          </DropdownMenuItem>
        )}

        <DropdownMenuItem onClick={logout}>Log out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ProfileMenu;
