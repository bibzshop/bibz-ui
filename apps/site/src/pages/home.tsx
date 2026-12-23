/**
 * The home page: the name cut out of the living field, one sentence, one line to copy, the
 * switch. Under it a real screen that follows the switch, four proofs, and the way in.
 */
import { lazy, Suspense, useRef } from "react";
import { Button } from "@/registry/base/ui/button";
import { useTheme } from "@/registry/core/lib/theme";
import { CopyLine } from "../copy-line";
import { useInView } from "../hooks";
import { SiteLink } from "../link";
import { Meta, TAGLINE } from "../meta";
import { INSTALL } from "../nav";
import { useFieldCalm, useFieldSection } from "../signal/field";
import { KineticHeadline } from "../signal/headline";
import { Print } from "../signal/print";
import { StyleStrip } from "../signal/style-switch";

const Screen = lazy(async () => ({ default: (await import("../home/screen")).Screen }));
const Proofs = lazy(async () => ({ default: (await import("../home/proofs")).Proofs }));

const GUTTER = "px-4 sm:px-6 lg:px-8";

function Hero() {
  const section = useRef<HTMLElement>(null);
  const words = useRef<HTMLDivElement>(null);
  useFieldSection(section, 0);
  useFieldCalm(words);
  return (
    <section ref={section} aria-labelledby="home-title" className={GUTTER}>
      <KineticHeadline
        id="home-title"
        wide={["BIBZ UI"]}
        narrow={["BIBZ", "UI"]}
        className="mt-[3svh] h-[30svh] sm:h-[38svh]"
      />
      <div ref={words} className="mt-[4svh] w-fit max-w-full bg-background py-5 pr-6 max-sm:pr-0">
        <p className="max-w-[24ch] text-[clamp(1.6rem,2.8vw,2.5rem)] leading-[1.06] tracking-tight text-balance type-display">
          {TAGLINE}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-3">
          <Button size="lg" asChild>
            <SiteLink to="/components">Browse components</SiteLink>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <SiteLink to="/docs">Get started</SiteLink>
          </Button>
          <CopyLine text={INSTALL} className="sm:ml-3" />
        </div>
      </div>
    </section>
  );
}

/** The switch and the screen it switches. The switch stays under the bar as long as the screen is on view. */
function Stage() {
  const { theme } = useTheme();
  const stage = useRef<HTMLDivElement>(null);
  const near = useInView(stage, "0px", true);
  return (
    <section aria-label="Pick a style" className="relative mt-[4svh]">
      <div className="sticky top-12 z-20 border-y border-line bg-background">
        <StyleStrip className={GUTTER} />
      </div>
      <div ref={stage} className={`min-h-[44rem] py-6 sm:py-10 lg:min-h-[40rem] ${GUTTER}`}>
        {near && (
          <Suspense fallback={null}>
            <Print printKey={theme.skin} className="mx-auto max-w-[92rem]">
              <Screen />
            </Print>
          </Suspense>
        )}
      </div>
    </section>
  );
}

function More() {
  const place = useRef<HTMLDivElement>(null);
  const near = useInView(place, "200px", true);
  return (
    <div ref={place} className={`min-h-[120rem] bg-background ${GUTTER}`}>
      <div className="mx-auto max-w-[92rem]">
        {near && (
          <Suspense fallback={null}>
            <Proofs />
          </Suspense>
        )}
      </div>
    </div>
  );
}

function Start() {
  const section = useRef<HTMLElement>(null);
  useFieldSection(section, 3);
  return (
    <section ref={section} aria-labelledby="home-start" className="border-t border-line">
      <div className={`bg-background py-12 sm:py-16 ${GUTTER}`}>
        <h2 id="home-start" className="mx-auto max-w-[92rem]">
          <SiteLink
            to="/components"
            className="inline-block max-w-[14ch] rounded-sm text-[clamp(2.4rem,7vw,6.5rem)] leading-[0.92] font-semibold tracking-tight transition-colors duration-fast type-display hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            See all {__COMPONENT_COUNT__} components
          </SiteLink>
        </h2>
      </div>
      <div aria-hidden className="h-[42svh]" />
    </section>
  );
}

export function HomePage() {
  return (
    <main tabIndex={-1} className="outline-none">
      <Meta />
      <Hero />
      <Stage />
      <More />
      <Start />
    </main>
  );
}
