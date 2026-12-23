import { Card, CardContent } from "@/registry/base/ui/card";
import {
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/registry/base/ui/carousel";

/** Inline pictures, so the demo needs no network. */
function scene(sky: [string, string], sun: string, hills: [string, string], x = 300) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="640" height="480" fill="url(#s)"/><circle cx="${x}" cy="210" r="46" fill="${sun}"/><path d="M0 330Q150 250 320 310T640 270V480H0Z" fill="${hills[0]}"/><path d="M0 390Q190 320 380 390T640 360V480H0Z" fill="${hills[1]}"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const TRIPS = [
  {
    city: "Lisbon",
    note: "Tram 28 and pastel de nata",
    price: "$420",
    image: scene(["#7cc4e8", "#fbe3c0"], "#fff4d6", ["#e0a26f", "#b8653f"], 420),
  },
  {
    city: "Kyoto",
    note: "Temples before the crowds",
    price: "$980",
    image: scene(["#f6c9d4", "#fdeee4"], "#fff", ["#8fae8b", "#4c7a5d"], 200),
  },
  {
    city: "Oaxaca",
    note: "Mezcal, markets and mole",
    price: "$610",
    image: scene(["#f0a35e", "#f9dfa6"], "#fff1cf", ["#9c5a4a", "#5d3440"], 340),
  },
  {
    city: "Reykjavik",
    note: "Northern lights in March",
    price: "$740",
    image: scene(["#14264a", "#3f8f8a"], "#d5f5e6", ["#28506b", "#122c42"], 480),
  },
  {
    city: "Cape Town",
    note: "Table Mountain at sunset",
    price: "$890",
    image: scene(["#54519a", "#f29c8c"], "#ffe0c2", ["#5d5b86", "#2c2f55"], 260),
  },
];

export default function CarouselDemo() {
  return (
    <div className="w-full max-w-md px-12">
      <Carousel aria-label="Trips">
        <CarouselContent>
          {TRIPS.map((trip) => (
            <CarouselItem key={trip.city} aria-label={trip.city}>
              <Card padding="none" className="overflow-hidden">
                <img src={trip.image} alt="" draggable={false} className="aspect-[3/2] w-full object-cover" />
                <CardContent className="space-y-0.5 p-4!">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="truncate font-medium">{trip.city}</h3>
                    <span className="shrink-0 text-sm text-muted-foreground tabular-nums">from {trip.price}</span>
                  </div>
                  <p className="text-sm text-muted-foreground text-pretty">{trip.note}</p>
                </CardContent>
              </Card>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
        <CarouselDots />
      </Carousel>
    </div>
  );
}

export const variants = {
  "Several per view": () => (
    <div className="w-full max-w-xl px-12">
      <Carousel opts={{ align: "start" }} aria-label="Cities">
        <CarouselContent>
          {TRIPS.map((trip) => (
            <CarouselItem key={trip.city} aria-label={trip.city} className="basis-1/2 sm:basis-1/3">
              <figure className="space-y-2">
                <img
                  src={trip.image}
                  alt=""
                  draggable={false}
                  className="aspect-square w-full rounded-(--card-radius) object-cover"
                />
                <figcaption className="text-sm font-medium">{trip.city}</figcaption>
              </figure>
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
  { name: "plugins", type: "EmblaPluginType[]", description: "Embla plugins (autoplay…)." },
  { name: "setApi", type: "(api: CarouselApi) => void", description: "Receive the Embla API." },
];
