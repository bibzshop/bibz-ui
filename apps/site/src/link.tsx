/** Links of the site: the page's code comes on hover or focus, the change of page is a short fade. */
import type { ComponentProps } from "react";
import { Link, NavLink } from "react-router";
import { preload } from "./routes";

const early = (to: unknown) => {
  const go = () => {
    if (typeof to === "string") preload(to);
  };
  return { onPointerEnter: go, onFocus: go, onTouchStart: go };
};

export function SiteLink(props: ComponentProps<typeof Link>) {
  return <Link viewTransition {...early(props.to)} {...props} />;
}

export function SiteNavLink(props: ComponentProps<typeof NavLink>) {
  return <NavLink viewTransition {...early(props.to)} {...props} />;
}
