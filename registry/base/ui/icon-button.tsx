/**
 * IconButton — a square button that carries only an icon.
 *
 * Props: `label` (required, becomes `aria-label`), `variant` (Button's, ghost by
 * default), `size` (`xs` | `sm` | `md` | `lg`, mapped to Button's icon sizes).
 */
import type * as React from "react";

import { Button } from "@/registry/base/ui/button";

const ICON_SIZE = { xs: "icon-xs", sm: "icon-sm", md: "icon", lg: "icon-lg" } as const;

export interface IconButtonProps extends Omit<React.ComponentProps<typeof Button>, "aria-label" | "size" | "asChild"> {
  /** Accessible name, required: the button has no text. */
  label: string;
  size?: keyof typeof ICON_SIZE;
}

function IconButton({ label, variant = "ghost", size = "md", type = "button", ...props }: IconButtonProps) {
  return (
    <Button
      data-slot="icon-button"
      type={type}
      variant={variant}
      size={ICON_SIZE[size]}
      aria-label={label}
      title={label}
      {...props}
    />
  );
}

export { IconButton };
