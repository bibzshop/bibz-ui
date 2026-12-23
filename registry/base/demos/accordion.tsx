import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  type AccordionVariant,
} from "@/registry/base/ui/accordion";

const faq = [
  {
    q: "Can I change plan later?",
    a: "Yes, at any time. You pay the difference for the days that remain, or get it back as credit.",
  },
  { q: "What happens when the trial ends?", a: "Your workspace turns read-only. Nothing is deleted for sixty days." },
  { q: "Do you offer a discount for schools?", a: "Half price for teachers and students, on every plan." },
];

function Faq({ variant }: { variant?: AccordionVariant }) {
  return (
    <Accordion type="single" collapsible defaultValue="item-0" variant={variant} className="w-full max-w-md">
      {faq.map((item, i) => (
        <AccordionItem key={item.q} value={`item-${i}`}>
          <AccordionTrigger>{item.q}</AccordionTrigger>
          <AccordionContent className="text-muted-foreground">{item.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export default function AccordionDemo() {
  return <Faq />;
}

export const variants = {
  Bordered: () => <Faq variant="bordered" />,
  Separated: () => <Faq variant="separated" />,
};

export const props = [
  { name: "type", type: '"single" | "multiple"', description: "One open item at a time, or several." },
  { name: "collapsible", type: "boolean", default: "false", description: "With type single: the open item can close." },
  { name: "variant", type: '"default" | "bordered" | "separated"', default: '"default"' },
];
