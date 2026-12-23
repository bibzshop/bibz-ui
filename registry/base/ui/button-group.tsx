/**
 * ButtonGroup — buttons joined into one control.
 * Props: `orientation` (horizontal | vertical). Parts: ButtonGroup, ButtonGroupText, ButtonGroupSeparator.
 */
import { cva, type VariantProps } from "class-variance-authority";
import { Separator } from "@/registry/base/ui/separator";
import { Slot } from "@/registry/core/lib/slot";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const buttonGroupVariants = cva(
  "flex w-fit items-stretch [--motion-press-scale:1] has-[>[data-slot=button-group]]:gap-2 [&>*]:focus-visible:relative [&>*]:focus-visible:z-10 has-[select[aria-hidden=true]:last-child]:[&>[data-slot=select-trigger]:last-of-type]:rounded-r-(--field-radius) [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1",
  {
    variants: {
      orientation: {
        horizontal:
          "[&>*:not(:first-child)]:rounded-l-none [&>*:not(:first-child)]:border-l-0 [&>*:not(:last-child)]:rounded-r-none",
        vertical:
          "flex-col [&>*:not(:first-child)]:rounded-t-none [&>*:not(:first-child)]:border-t-0 [&>*:not(:last-child)]:rounded-b-none",
      },
    },
    defaultVariants: {
      orientation: "horizontal",
    },
  },
);

function ButtonGroup({
  className,
  orientation,
  effect,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof buttonGroupVariants> & { effect?: EffectProp }) {
  return (
    <div
      role="group"
      data-slot="button-group"
      data-orientation={orientation}
      {...effectProps(effect)}
      className={cn(buttonGroupVariants({ orientation }), effectClass(effect), className)}
      {...props}
    />
  );
}

function ButtonGroupText({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<"div"> & {
  asChild?: boolean;
}) {
  const Comp = asChild ? Slot : "div";

  return (
    <Comp
      data-slot="button-group-text"
      className={cn(
        "flex items-center gap-2 rounded-(--button-radius) border border-input bg-muted px-3 text-sm text-muted-foreground shadow-(--button-shadow) [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

function ButtonGroupSeparator({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="button-group-separator"
      orientation={orientation}
      className={cn(
        "relative m-0! self-stretch bg-input data-[orientation=vertical]:h-auto",
        // Between two filled buttons, a seam of the label's colour, not a grey line.
        "[[data-variant=default]+&]:bg-[color-mix(in_oklab,var(--primary),var(--primary-foreground)_26%)] [[data-variant=destructive]+&]:bg-[color-mix(in_oklab,var(--fill-destructive),var(--destructive-foreground)_26%)] [[data-variant=inverse]+&]:bg-[color-mix(in_oklab,var(--surface-inverse),var(--text-inverse)_26%)]",
        className,
      )}
      {...props}
    />
  );
}

export { ButtonGroup, ButtonGroupSeparator, ButtonGroupText, buttonGroupVariants };
