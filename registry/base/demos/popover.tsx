import { Button } from "@/registry/base/ui/button";
import { Input } from "@/registry/base/ui/input";
import { Label } from "@/registry/base/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/registry/base/ui/popover";

export default function PopoverDemo() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">Resize layer</Button>
      </PopoverTrigger>
      <PopoverContent className="w-72" onOpenAutoFocus={(event) => event.preventDefault()}>
        <PopoverHeader>
          <PopoverTitle>Dimensions</PopoverTitle>
          <PopoverDescription>Set the size of the selected layer.</PopoverDescription>
        </PopoverHeader>
        <div className="mt-4 grid grid-cols-3 items-center gap-3">
          <Label htmlFor="popover-width">Width</Label>
          <Input id="popover-width" defaultValue="1280 px" className="col-span-2 h-8" />
          <Label htmlFor="popover-height">Height</Label>
          <Input id="popover-height" defaultValue="720 px" className="col-span-2 h-8" />
        </div>
      </PopoverContent>
    </Popover>
  );
}
