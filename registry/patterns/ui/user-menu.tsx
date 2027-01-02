"use client";

/**
 * User menu — the signed-in person's dropdown: who you are, profile, settings,
 * the theme (light, dark, system), your own items, sign out. Two triggers: an
 * avatar button (a top bar) or a row with name and email (a sidebar footer;
 * it folds to the avatar in an icon-collapsed sidebar). Presentational: the
 * user, the theme and every action come in as props.
 *
 *   <UserMenu user={{ name: "Camille Durand", email: "camille@halden.io" }}
 *     theme={mode} onThemeChange={setMode} onProfile={…} onSettings={…} onSignOut={signOut} />
 *   <UserMenu trigger="row" … >
 *     <DropdownMenuItem>Keyboard shortcuts</DropdownMenuItem>
 *   </UserMenu>
 *
 * Props: `user` (`name`, `email`, `image`), `trigger` ("avatar" | "row", or
 * your own element), `theme` + `onThemeChange` (the theme radio, hidden
 * without the callback), `onProfile`, `onSettings`, `onSignOut`, `children`
 * (extra items, after settings), `side` / `align` of the menu, `labels`.
 * Also exported: `UserAvatar` (image or initials).
 */
import type * as React from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/registry/base/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { ChevronsUpDown, LogOut, Monitor, Moon, Settings, Sun, SunMoon, User } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export interface UserMenuUser {
  name: string;
  email?: string;
  image?: string;
}

export type UserMenuTheme = "light" | "dark" | "system";

export interface UserMenuLabels {
  trigger: string;
  profile: string;
  settings: string;
  theme: string;
  light: string;
  dark: string;
  system: string;
  signOut: string;
}

export const USER_MENU_LABELS: UserMenuLabels = {
  trigger: "Account menu",
  profile: "Profile",
  settings: "Settings",
  theme: "Theme",
  light: "Light",
  dark: "Dark",
  system: "System",
  signOut: "Sign out",
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

function UserAvatar({ user, className, ...props }: React.ComponentProps<typeof Avatar> & { user: UserMenuUser }) {
  return (
    <Avatar data-slot="user-avatar" className={className} {...props}>
      {user.image ? <AvatarImage src={user.image} alt="" /> : null}
      <AvatarFallback>{initials(user.name)}</AvatarFallback>
    </Avatar>
  );
}

export interface UserMenuProps {
  user: UserMenuUser;
  /** "avatar" (default), "row" (avatar, name, email: a sidebar footer), or your own trigger element. */
  trigger?: "avatar" | "row" | React.ReactElement;
  theme?: UserMenuTheme;
  onThemeChange?: (theme: UserMenuTheme) => void;
  onProfile?: () => void;
  onSettings?: () => void;
  onSignOut?: () => void;
  /** Extra menu items, after Profile and Settings. */
  children?: React.ReactNode;
  side?: React.ComponentProps<typeof DropdownMenuContent>["side"];
  align?: React.ComponentProps<typeof DropdownMenuContent>["align"];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** `false` leaves the page behind scrollable and clickable. */
  modal?: boolean;
  labels?: Partial<UserMenuLabels>;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  className?: string;
}

function UserMenu({
  user,
  trigger = "avatar",
  theme = "system",
  onThemeChange,
  onProfile,
  onSettings,
  onSignOut,
  children,
  side,
  align = "end",
  open,
  onOpenChange,
  modal,
  labels: labelsProp,
  effect,
  className,
}: UserMenuProps) {
  const l = { ...USER_MENU_LABELS, ...labelsProp };
  const ThemeIcon = theme === "light" ? Sun : theme === "dark" ? Moon : SunMoon;

  let triggerNode: React.ReactElement;
  if (trigger === "avatar") {
    triggerNode = (
      <button
        type="button"
        data-slot="user-menu-trigger"
        {...effectProps(effect)}
        className={cn(
          "press cursor-pointer rounded-full outline-none hover:ring-[3px] hover:ring-foreground/8 focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:ring-[3px] data-[state=open]:ring-foreground/8",
          effectClass(effect),
          className,
        )}
      >
        <UserAvatar user={user} effect={effect} aria-hidden />
        <span className="sr-only">{`${l.trigger}, ${user.name}`}</span>
      </button>
    );
  } else if (trigger === "row") {
    triggerNode = (
      <button
        type="button"
        data-slot="user-menu-trigger"
        // Folded to its avatar in an icon sidebar, the row still says who it is.
        title={user.name}
        {...effectProps(effect)}
        className={cn(
          "flex w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-(--nav-radius) p-2 text-start text-sm outline-none transition-colors duration-fast ease-standard hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring data-[state=open]:bg-sidebar-accent group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:p-0",
          effectClass(effect),
          className,
        )}
      >
        <UserAvatar user={user} effect={effect} aria-hidden className="group-data-[collapsible=icon]:size-8" />
        <span className="grid min-w-0 flex-1 leading-tight group-data-[collapsible=icon]:hidden">
          <span className="truncate font-medium">{user.name}</span>
          {user.email ? <span className="truncate text-xs text-muted-foreground">{user.email}</span> : null}
        </span>
        <span className="sr-only">{l.trigger}</span>
        <ChevronsUpDown
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden"
        />
      </button>
    );
  } else {
    triggerNode = trigger;
  }

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange} modal={modal}>
      <DropdownMenuTrigger asChild>{triggerNode}</DropdownMenuTrigger>
      <DropdownMenuContent
        data-slot="user-menu-content"
        side={side ?? (trigger === "row" ? "top" : "bottom")}
        align={align}
        effect={effect}
        className="w-64"
      >
        <DropdownMenuLabel className="flex items-center gap-2.5 py-2 font-normal text-foreground">
          <UserAvatar user={user} />
          <span className="grid min-w-0 leading-tight">
            <span className="truncate text-sm font-medium">{user.name}</span>
            {user.email ? <span className="truncate text-xs text-muted-foreground">{user.email}</span> : null}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {onProfile ? (
            <DropdownMenuItem onSelect={onProfile}>
              <User aria-hidden />
              {l.profile}
            </DropdownMenuItem>
          ) : null}
          {onSettings ? (
            <DropdownMenuItem onSelect={onSettings}>
              <Settings aria-hidden />
              {l.settings}
            </DropdownMenuItem>
          ) : null}
          {children}
        </DropdownMenuGroup>
        {onThemeChange ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <ThemeIcon aria-hidden />
                {l.theme}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent effect={effect}>
                <DropdownMenuRadioGroup value={theme} onValueChange={(v) => onThemeChange(v as UserMenuTheme)}>
                  <DropdownMenuRadioItem value="light">
                    <Sun aria-hidden />
                    {l.light}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="dark">
                    <Moon aria-hidden />
                    {l.dark}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="system">
                    <Monitor aria-hidden />
                    {l.system}
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </>
        ) : null}
        {onSignOut ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onSignOut}>
              <LogOut aria-hidden />
              {l.signOut}
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { UserAvatar, UserMenu };
