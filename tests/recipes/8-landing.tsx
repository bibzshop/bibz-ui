/**
 * Landing hero: a background effect, animated text, a staggered grid of poster cards
 * Add: mesh-gradient text-reveal stagger poster-card button
 * Effects sit behind content in a `relative` box. Animated components obey reduced motion by themselves.
 */
import { Button } from "@/registry/base/ui/button";
import { ArrowRight } from "@/registry/core/lib/icons";
import { MeshGradient } from "@/registry/fx/ui/mesh-gradient";
import { Stagger } from "@/registry/motion/ui/stagger";
import { TextReveal } from "@/registry/motion/ui/text-reveal";
import {
  PosterCard,
  PosterCardContent,
  PosterCardMedia,
  PosterCardMeta,
  PosterCardTitle,
} from "@/registry/patterns/ui/poster-card";

const FILMS = [
  { id: "arrival", title: "Arrival", meta: "2016 · Sci-fi", poster: "/posters/arrival.jpg" },
  { id: "heat", title: "Heat", meta: "1995 · Crime", poster: "/posters/heat.jpg" },
];

export default function Landing() {
  return (
    <main>
      <section className="relative overflow-hidden px-6 py-24 text-center">
        <MeshGradient opacity={0.7} />
        <div className="relative">
          <TextReveal as="h1" by="words" className="text-5xl font-semibold tracking-tight type-display">
            Every film you love, in one place
          </TextReveal>
          <Button size="lg" className="mt-8">
            Start watching <ArrowRight />
          </Button>
        </div>
      </section>
      <Stagger className="grid grid-cols-2 gap-4 p-6 sm:grid-cols-4">
        {FILMS.map((film) => (
          <PosterCard key={film.id} asChild>
            <a href={`/films/${film.id}`}>
              <PosterCardMedia>
                <img src={film.poster} alt="" />
              </PosterCardMedia>
              <PosterCardContent>
                <PosterCardTitle>{film.title}</PosterCardTitle>
                <PosterCardMeta>{film.meta}</PosterCardMeta>
              </PosterCardContent>
            </a>
          </PosterCard>
        ))}
      </Stagger>
    </main>
  );
}
