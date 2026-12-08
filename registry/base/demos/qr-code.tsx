import { QrCode, QrCodeDownload } from "@/registry/base/ui/qr-code";
import { Sparkles } from "@/registry/core/lib/icons";

export default function QrCodeDemo() {
  return (
    <QrCode value="https://bibz.dev/components/qr-code" label="Link to the QR code page">
      <QrCodeDownload filename="bibz-qr" />
    </QrCode>
  );
}

export const variants = {
  "With a logo": () => (
    <QrCode
      value="https://bibz.dev"
      logo={
        <span className="flex size-full items-center justify-center rounded-(--badge-radius) bg-primary text-primary-foreground">
          <Sparkles className="size-1/2" />
        </span>
      }
    >
      <QrCodeDownload format="svg" />
    </QrCode>
  ),
  "Error correction levels": () => (
    <div className="flex flex-wrap justify-center gap-4">
      {(["L", "M", "Q", "H"] as const).map((level) => (
        <QrCode
          key={level}
          value="otpauth://totp/Bibz:ada@example.com?secret=JBSWY3DPEHPK3PXP"
          level={level}
          size={120}
        >
          <figcaption className="text-xs text-muted-foreground">Level {level}</figcaption>
        </QrCode>
      ))}
    </div>
  ),
  "No margin, small": () => <QrCode value="WIFI:T:WPA;S:Studio;P:correct-horse;;" size={96} margin={1} />,
};

export const props = [
  { name: "value", type: "string" },
  { name: "size", type: "number", default: "176", description: "Pixels." },
  { name: "level", type: '"L" | "M" | "Q" | "H"', default: '"M" ("H" with a logo)' },
  { name: "margin", type: "number", default: "4", description: "Quiet zone, in modules." },
  { name: "label", type: "string", default: "the value", description: "Accessible name." },
  { name: "logo", type: "ReactNode", description: "Centred; the modules under it are cleared." },
  { name: "logoSize", type: "number", default: "0.22", description: "Fraction of the code." },
  { name: "<QrCodeDownload format filename />", type: '"png" | "svg"', default: '"png"' },
];
