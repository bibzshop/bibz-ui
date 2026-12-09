import { Card, CardContent } from "@/registry/base/ui/card";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/registry/base/ui/carousel";

const slides = [1, 2, 3, 4, 5];

export default function CarouselDemo() {
  return (
    <div className="w-full px-12">
      <Carousel className="mx-auto w-full max-w-xs">
        <CarouselContent>
          {slides.map((n) => (
            <CarouselItem key={n}>
              <Card>
                <CardContent className="flex aspect-square items-center justify-center p-6">
                  <span className="text-4xl font-semibold">{n}</span>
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
      <Carousel opts={{ align: "start" }} className="mx-auto w-full max-w-sm">
        <CarouselContent>
          {slides.map((n) => (
            <CarouselItem key={n} className="basis-1/2 sm:basis-1/3">
              <div className="flex aspect-square items-center justify-center rounded-(--card-radius) border text-2xl font-semibold">
                {n}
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
