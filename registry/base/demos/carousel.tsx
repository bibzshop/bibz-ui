import { Card, CardContent } from "@/registry/base/ui/card";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/registry/base/ui/carousel";

const slides = [
  { city: "Lisbon", note: "Tram 28 and pastel de nata", price: "from $420", tone: "from-primary/70 to-accent" },
  { city: "Kyoto", note: "Temples before the crowds", price: "from $980", tone: "from-accent to-primary/60" },
  { city: "Oaxaca", note: "Mezcal, markets and mole", price: "from $610", tone: "from-primary/50 to-secondary" },
  { city: "Reykjavik", note: "Northern lights in March", price: "from $740", tone: "from-secondary to-primary/70" },
  { city: "Cape Town", note: "Table Mountain at sunset", price: "from $890", tone: "from-accent/80 to-primary/50" },
];

export default function CarouselDemo() {
  return (
    <div className="w-full px-12">
      <Carousel className="mx-auto w-full max-w-sm">
        <CarouselContent>
          {slides.map((s) => (
            <CarouselItem key={s.city}>
              <Card className="gap-0 overflow-hidden p-0">
                <div className={`aspect-[4/3] bg-linear-to-br ${s.tone}`} />
                <CardContent className="space-y-1 p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="truncate text-base font-semibold">{s.city}</h3>
                    <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{s.price}</span>
                  </div>
                  <p className="text-sm text-muted-foreground text-pretty">{s.note}</p>
                </CardContent>
              </Card>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  );
}

export const variants = {
  "Several per view": () => (
    <div className="w-full px-12">
      <Carousel opts={{ align: "start" }} className="mx-auto w-full max-w-md">
        <CarouselContent>
          {slides.map((s) => (
            <CarouselItem key={s.city} className="basis-1/2 sm:basis-1/3">
              <div
                className={`flex aspect-square items-end rounded-(--card-radius) bg-linear-to-br p-3 text-sm font-semibold text-primary-foreground ${s.tone}`}
              >
                {s.city}
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  ),
};

export const props = [
  { name: "orientation", type: '"horizontal" | "vertical"', default: '"horizontal"' },
  { name: "opts", type: "EmblaOptionsType", description: "Embla options (align, loop…)." },
  { name: "setApi", type: "(api: CarouselApi) => void", description: "Receive the Embla API." },
];
