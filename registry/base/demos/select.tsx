import { Label } from "@/registry/base/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/registry/base/ui/select";

export default function SelectDemo() {
  return (
    <div className="grid w-full max-w-sm gap-2">
      <Label htmlFor="select-fruit">Favourite fruit</Label>
      <Select defaultValue="banana">
        <SelectTrigger id="select-fruit" className="w-full" aria-describedby="select-fruit-hint">
          <SelectValue placeholder="Select a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Fruits</SelectLabel>
            <SelectItem value="apple">Apple</SelectItem>
            <SelectItem value="banana">Banana</SelectItem>
            <SelectItem value="blueberry">Blueberry</SelectItem>
          </SelectGroup>
          <SelectSeparator />
          <SelectGroup>
            <SelectLabel>Vegetables</SelectLabel>
            <SelectItem value="carrot">Carrot</SelectItem>
            <SelectItem value="leek">Leek</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
      <p id="select-fruit-hint" className="text-sm text-muted-foreground">
        Used to personalise your lunch order.
      </p>
    </div>
  );
}

export const variants = {
  Small: () => (
    <Select>
      <SelectTrigger size="sm" className="w-40" aria-label="Size">
        <SelectValue placeholder="Size" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="s">Small</SelectItem>
        <SelectItem value="m">Medium</SelectItem>
        <SelectItem value="l">Large</SelectItem>
      </SelectContent>
    </Select>
  ),
};

export const props = [
  { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "On SelectTrigger." },
];
