import { Alert, AlertActions, AlertDescription, AlertTitle } from "@/registry/base/ui/alert";
import { Button } from "@/registry/base/ui/button";
import { AlertCircle, CircleCheck, Info, Terminal, TriangleAlert } from "@/registry/core/lib/icons";

export const layout = "center";

export default function AlertDemo() {
  return (
    <div className="mx-auto grid w-full max-w-lg gap-3" data-enter>
      <Alert>
        <Terminal />
        <AlertTitle>Version 4.2 of the CLI is out</AlertTitle>
        <AlertDescription>Installs are twice as fast, and search works offline.</AlertDescription>
      </Alert>
      <Alert variant="success">
        <CircleCheck />
        <AlertTitle>Deployment live</AlertTitle>
        <AlertDescription>Build #482 is serving traffic on app.acme.dev.</AlertDescription>
      </Alert>
      <Alert variant="warning">
        <TriangleAlert />
        <AlertTitle>Storage almost full</AlertTitle>
        <AlertDescription>You have used 9.2 GB of your 10 GB plan.</AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <AlertCircle />
        <AlertTitle>Payment failed</AlertTitle>
        <AlertDescription>
          The card ending in 4242 was declined. Your projects stay online until 30 June.
        </AlertDescription>
        <AlertActions>
          <Button size="xs">Update the card</Button>
          <Button size="xs" variant="ghost">
            See the invoice
          </Button>
        </AlertActions>
      </Alert>
    </div>
  );
}

export const variants = {
  Info: () => (
    <Alert variant="info" className="max-w-md">
      <Info />
      <AlertTitle>Scheduled maintenance</AlertTitle>
      <AlertDescription>Sunday 02:00–03:00 UTC. Exports may be unavailable.</AlertDescription>
    </Alert>
  ),
  Dismissible: () => (
    <Alert dismissible className="max-w-md">
      <Info />
      <AlertTitle>Two-factor is off</AlertTitle>
      <AlertDescription>Protect your account by turning it on in Security settings.</AlertDescription>
    </Alert>
  ),
};

export const props = [
  {
    name: "variant",
    type: '"default" | "destructive" | "info" | "success" | "warning"',
    default: '"default"',
    description: "Semantic tone.",
  },
  { name: "dismissible", type: "boolean", default: "false", description: "Shows a dismiss button." },
  { name: "onDismiss", type: "() => void", default: "-", description: "Called after dismissal." },
];
