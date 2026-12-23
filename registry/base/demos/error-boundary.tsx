import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { ErrorBoundary, ErrorFallback, useErrorBoundary } from "@/registry/base/ui/error-boundary";
import {
  StatCard,
  StatCardDelta,
  StatCardHelper,
  StatCardLabel,
  StatCardSparkline,
  StatCardValue,
} from "@/registry/base/ui/stat-card";

function Orders({ broken }: { broken: boolean }) {
  if (broken) throw new TypeError("Cannot read properties of undefined (reading 'points')");
  return (
    <StatCard>
      <StatCardLabel>Orders today</StatCardLabel>
      <StatCardValue>1,284</StatCardValue>
      <StatCardHelper>
        <StatCardDelta locale="en-US" value={6.4} /> vs yesterday
      </StatCardHelper>
      <StatCardSparkline bleed values={[62, 58, 71, 80, 77, 91, 104, 98, 112, 121]} />
    </StatCard>
  );
}

function Loader() {
  const { showBoundary } = useErrorBoundary();
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => setTimeout(() => showBoundary(new Error("The request timed out after 30 s.")), 100)}
    >
      Fail a request
    </Button>
  );
}

export default function ErrorBoundaryDemo() {
  const [broken, setBroken] = React.useState(false);
  return (
    <div className="grid w-full max-w-md gap-3">
      <ErrorBoundary resetKeys={[broken]} onReset={() => setBroken(false)}>
        <Orders broken={broken} />
      </ErrorBoundary>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={broken} onClick={() => setBroken(true)}>
          Break the card
        </Button>
        <ErrorBoundary
          fallback={({ reset }) => (
            <Button size="sm" variant="ghost" onClick={reset}>
              Request failed. Retry
            </Button>
          )}
        >
          <Loader />
        </ErrorBoundary>
      </div>
    </div>
  );
}

export const variants = {
  "Fallback alone": () => (
    <ErrorFallback
      className="max-w-md"
      error={new Error("Failed to fetch dynamically imported module: /assets/settings-3f2a.js")}
      title="This view did not load"
      description="Check your connection, then try again."
      onRetry={() => {}}
    />
  ),
  "Without details": () => <ErrorFallback className="max-w-md" details={false} onRetry={() => {}} />,
};

export const props = [
  { name: "fallback", type: "ReactNode | ({ error, reset }) => ReactNode", default: "<ErrorFallback />" },
  { name: "resetKeys", type: "unknown[]", description: "A change clears the error (route, record id)." },
  { name: "onError", type: "(error, info) => void", description: "Report it; info.componentStack." },
  { name: "onReset", type: "() => void", description: "Called by Try again, before the remount." },
  { name: "labels", type: "{ title, description, retry, details }", description: "The default fallback's texts." },
  { name: "useErrorBoundary()", type: "{ showBoundary(error) }", description: "Async errors to the boundary." },
];
