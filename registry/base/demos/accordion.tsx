import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/registry/base/ui/accordion";

const faq = [
  { q: "Is it accessible?", a: "Yes. It follows the WAI-ARIA design pattern." },
  { q: "Is it themed?", a: "Yes. It follows every palette and design style." },
  { q: "Is it animated?", a: "Yes. The timings follow the style's motion roles." },
];

export default function AccordionDemo() {
  return (
    <Accordion type="single" collapsible defaultValue="item-0" className="w-full max-w-md">
      {faq.map((item, i) => (
        <AccordionItem key={item.q} value={`item-${i}`}>
          <AccordionTrigger>{item.q}</AccordionTrigger>
          <AccordionContent>{item.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

export const props = [
  { name: "type", type: '"single" | "multiple"', description: "One open item at a time, or several." },
  { name: "collapsible", type: "boolean", default: "false", description: "With type single: the open item can close." },
];
