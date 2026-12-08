import * as React from "react";

/** What the dashboard renders for an `href`: a plain `<a>` unless a router link is provided. */
export type DashboardLinkComponent = React.ComponentType<{
  href: string;
  className?: string | undefined;
  style?: React.CSSProperties | undefined;
  children?: React.ReactNode;
}>;

const Anchor: DashboardLinkComponent = ({ href, className, style, children }) => (
  <a href={href} className={className} style={style}>
    {children}
  </a>
);

/** Provide your router's link (Next `Link`, TanStack `Link`…) to every dashboard link. */
export const DashboardLinkContext = React.createContext<DashboardLinkComponent>(Anchor);

export function DashboardLink(props: React.ComponentProps<DashboardLinkComponent>) {
  const Component = React.useContext(DashboardLinkContext);
  return <Component {...props} />;
}
