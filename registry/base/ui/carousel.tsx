"use client";

import useEmblaCarousel, { type UseEmblaCarouselType } from "embla-carousel-react";
/**
 * Carousel — a horizontal or vertical slider (Embla).
 * Props: `orientation`, `opts`, `plugins`, `setApi`. Parts: Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext, CarouselDots.
 * Arrow keys move it (up and down when vertical); under reduced motion it jumps.
 */
import * as React from "react";
import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { Button } from "@/registry/base/ui/button";
import { ArrowLeft, ArrowRight } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

type CarouselApi = UseEmblaCarouselType[1];
type UseCarouselParameters = Parameters<typeof useEmblaCarousel>;
type CarouselOptions = UseCarouselParameters[0];
type CarouselPlugin = UseCarouselParameters[1];

type CarouselProps = {
  opts?: CarouselOptions;
  plugins?: CarouselPlugin;
  orientation?: "horizontal" | "vertical";
  setApi?: (api: CarouselApi) => void;
  /** Material surface effect modifier. */
  effect?: EffectProp;
};

type CarouselContextProps = {
  carouselRef: ReturnType<typeof useEmblaCarousel>[0];
  api: ReturnType<typeof useEmblaCarousel>[1];
  scrollPrev: () => void;
  scrollNext: () => void;
  canScrollPrev: boolean;
  canScrollNext: boolean;
} & CarouselProps;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const CarouselContext = React.createContext<CarouselContextProps | null>(null);

function useCarousel() {
  const context = React.useContext(CarouselContext);

  if (!context) {
    throw new Error("useCarousel must be used within a <Carousel />");
  }

  return context;
}

function Carousel({
  orientation = "horizontal",
  opts,
  setApi,
  plugins,
  effect,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & CarouselProps) {
  const [carouselRef, api] = useEmblaCarousel(
    {
      ...opts,
      axis: orientation === "horizontal" ? "x" : "y",
    },
    plugins,
  );
  const [canScrollPrev, setCanScrollPrev] = React.useState(false);
  const [canScrollNext, setCanScrollNext] = React.useState(false);

  const onSelect = React.useCallback((api: CarouselApi) => {
    if (!api) return;
    setCanScrollPrev(api.canScrollPrev());
    setCanScrollNext(api.canScrollNext());
  }, []);

  const scrollPrev = React.useCallback(() => {
    api?.scrollPrev(reducedMotion());
  }, [api]);

  const scrollNext = React.useCallback(() => {
    api?.scrollNext(reducedMotion());
  }, [api]);

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      // The arrows belong to the field, the slider or the menu that has the focus.
      if (
        (event.target as HTMLElement).closest("input, textarea, select, [contenteditable], [role=slider], [role=tab]")
      )
        return;
      if (event.key === (orientation === "vertical" ? "ArrowUp" : "ArrowLeft")) {
        event.preventDefault();
        scrollPrev();
      } else if (event.key === (orientation === "vertical" ? "ArrowDown" : "ArrowRight")) {
        event.preventDefault();
        scrollNext();
      }
    },
    [scrollPrev, scrollNext, orientation],
  );

  React.useEffect(() => {
    if (!api || !setApi) return;
    setApi(api);
  }, [api, setApi]);

  React.useEffect(() => {
    if (!api) return;
    onSelect(api);
    api.on("reInit", onSelect);
    api.on("select", onSelect);

    return () => {
      api.off("reInit", onSelect);
      api.off("select", onSelect);
    };
  }, [api, onSelect]);

  return (
    <CarouselContext.Provider
      value={{
        carouselRef,
        api: api,
        opts,
        orientation: orientation || (opts?.axis === "y" ? "vertical" : "horizontal"),
        scrollPrev,
        scrollNext,
        canScrollPrev,
        canScrollNext,
      }}
    >
      <div
        onKeyDownCapture={handleKeyDown}
        {...effectProps(effect)}
        className={cn("relative", effectClass(effect), className)}
        role="region"
        aria-roledescription="carousel"
        data-slot="carousel"
        {...props}
      >
        {children}
      </div>
    </CarouselContext.Provider>
  );
}

function CarouselContent({ className, ...props }: React.ComponentProps<"div">) {
  const { carouselRef, orientation } = useCarousel();

  return (
    <div
      ref={carouselRef} // Clipped a little outside the frame, inside the gap: a card keeps its shadow and no neighbour shows.
      className="overflow-hidden supports-[overflow-clip-margin:1px]:[overflow-clip-margin:12px] supports-[overflow-clip-margin:1px]:overflow-clip"
      data-slot="carousel-content"
    >
      <div className={cn("flex", orientation === "horizontal" ? "-ml-4" : "-mt-4 flex-col", className)} {...props} />
    </div>
  );
}

function CarouselItem({ className, ...props }: React.ComponentProps<"div">) {
  const { orientation } = useCarousel();

  return (
    <div
      role="group"
      aria-roledescription="slide"
      data-slot="carousel-item"
      className={cn("min-w-0 shrink-0 grow-0 basis-full", orientation === "horizontal" ? "pl-4" : "pt-4", className)}
      {...props}
    />
  );
}

function CarouselPrevious({
  className,
  variant = "outline",
  size = "icon-sm",
  ...props
}: React.ComponentProps<typeof Button>) {
  const { orientation, scrollPrev, canScrollPrev } = useCarousel();

  return (
    <Button
      data-slot="carousel-previous"
      variant={variant}
      size={size}
      className={cn(
        "absolute",
        orientation === "horizontal"
          ? "top-1/2 -left-12 -translate-y-1/2"
          : "-top-12 left-1/2 -translate-x-1/2 rotate-90",
        className,
      )}
      disabled={!canScrollPrev}
      onClick={scrollPrev}
      {...props}
    >
      <ArrowLeft />
      <span className="sr-only">Previous slide</span>
    </Button>
  );
}

function CarouselNext({
  className,
  variant = "outline",
  size = "icon-sm",
  ...props
}: React.ComponentProps<typeof Button>) {
  const { orientation, scrollNext, canScrollNext } = useCarousel();

  return (
    <Button
      data-slot="carousel-next"
      variant={variant}
      size={size}
      className={cn(
        "absolute",
        orientation === "horizontal"
          ? "top-1/2 -right-12 -translate-y-1/2"
          : "-bottom-12 left-1/2 -translate-x-1/2 rotate-90",
        className,
      )}
      disabled={!canScrollNext}
      onClick={scrollNext}
      {...props}
    >
      <ArrowRight />
      <span className="sr-only">Next slide</span>
    </Button>
  );
}

/** One dot per stop; a pill marks the current one and travels to the next. Click to go there. */
function CarouselDots({ className, ...props }: React.ComponentProps<"div">) {
  const { api } = useCarousel();
  const [state, setState] = React.useState({ count: 0, selected: 0 });

  React.useEffect(() => {
    if (!api) return;
    const update = () => setState({ count: api.scrollSnapList().length, selected: api.selectedScrollSnap() });
    update();
    api.on("reInit", update);
    api.on("select", update);
    return () => {
      api.off("reInit", update);
      api.off("select", update);
    };
  }, [api]);

  if (state.count < 2) return null;
  return (
    <div
      data-slot="carousel-dots"
      className={cn("relative mx-auto mt-2 flex w-fit items-center justify-center", className)}
      {...props}
    >
      <SelectionMark
        active="[aria-current]"
        className="before:absolute before:inset-x-1 before:top-1/2 before:h-1.5 before:-translate-y-1/2 before:rounded-pill before:bg-foreground"
      />
      {Array.from({ length: state.count }, (_, index) => (
        <button
          key={index}
          type="button"
          aria-label={`Go to slide ${index + 1} of ${state.count}`}
          aria-current={index === state.selected || undefined}
          onClick={() => api?.scrollTo(index, reducedMotion())}
          className="group/dot flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-pill outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:h-9"
        >
          <span className="size-1.5 rounded-pill bg-foreground/25 transition-[background-color,opacity] duration-fast ease-standard group-hover/dot:bg-foreground/50 group-aria-current/dot:opacity-0" />
        </button>
      ))}
    </div>
  );
}

export { Carousel, type CarouselApi, CarouselContent, CarouselDots, CarouselItem, CarouselNext, CarouselPrevious };
