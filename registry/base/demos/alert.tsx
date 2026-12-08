import { Alert, AlertDescription, AlertTitle } from "@/registry/base/ui/alert";
import { AlertCircle, Terminal } from "@/registry/core/lib/icons";

export default function AlertDemo() {
  return (
    <Alert className="max-w-md">
      <Terminal />
      <AlertTitle>Heads up!</AlertTitle>
      <AlertDescription>You can add components to your app using the CLI.</AlertDescription>
    </Alert>
  );
}

export const variants = {
  Destructive: () => (
    <Alert variant="destructive" className="max-w-md">
      <AlertCircle />
      <AlertTitle>Payment failed</AlertTitle>
      <AlertDescription>Your card was declined. Update your billing details and try again.</AlertDescription>
    </Alert>
  ),
};

export const props = [{ name: "variant", type: '"default" | "destructive"', default: '"default"' }];
