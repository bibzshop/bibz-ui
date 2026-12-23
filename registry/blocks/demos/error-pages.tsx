import { ErrorPage } from "@/registry/blocks/ui/error-pages";

export const layout = "fullscreen";

const noop = () => {};

export default function ErrorPagesDemo() {
  return (
    <div className="h-svh overflow-y-auto">
      <ErrorPage kind="not-found" visual="scene" onHome={noop} onBack={noop} onSearch={noop} />
    </div>
  );
}

export const variants = {
  "500, scene": () => (
    <ErrorPage kind="server-error" visual="scene" errorId="req_9f3c21ab7e" onRetry={noop} onHome={noop} />
  ),
  "Offline, scene": () => <ErrorPage kind="offline" visual="scene" onRetry={noop} />,
  "404": () => <ErrorPage kind="not-found" onHome={noop} onBack={noop} onSearch={noop} />,
  "500, server error": () => <ErrorPage kind="server-error" errorId="req_9f3c21ab7e" onRetry={noop} onHome={noop} />,
  Offline: () => <ErrorPage kind="offline" onRetry={noop} />,
  Maintenance: () => <ErrorPage kind="maintenance" notice="We expect to be back at 14:00 CET." />,
  "403, no access": () => (
    <ErrorPage
      kind="forbidden"
      account="camille@halden.io"
      onRequestAccess={noop}
      onSwitchAccount={noop}
      onHome={noop}
    />
  ),
  "404, dither": () => <ErrorPage kind="not-found" visual="dither" onHome={noop} onBack={noop} />,
  "500, dither": () => <ErrorPage kind="server-error" visual="dither" errorId="req_9f3c21ab7e" onRetry={noop} />,
};

export const props = [
  {
    name: "kind",
    type: '"not-found" | "server-error" | "offline" | "maintenance" | "forbidden"',
    default: '"not-found"',
    description: "Picks the code, icon and copy from `ERROR_PAGE_CONTENT`.",
  },
  {
    name: "visual",
    type: '"icon" | "scene" | "dither"',
    default: '"icon"',
    description: "The `empty` layout with an icon, a landscape under the message, or the `dither-empty-state` motif.",
  },
  { name: "scene", type: "SceneId | string", description: "Another scene, or the URL of your own picture." },
  {
    name: "code / title / description / icon",
    type: "string / string / string / ReactNode",
    description: "Override the copy.",
  },
  {
    name: "onHome / onBack / onRetry",
    type: "() => void",
    description: "Each button shows only with its callback (Retry on 500 and offline).",
  },
  { name: "onSearch", type: "(query) => void", description: "404: a search field." },
  {
    name: "onRequestAccess / onSwitchAccount / account",
    type: "() => void / () => void / string",
    description: "403.",
  },
  { name: "errorId", type: "string", description: "500: an id to copy for support." },
  { name: "notice", type: "ReactNode", description: "Maintenance: when it ends." },
  { name: "statusHref", type: "string", default: '"#status"', description: "The status page, on 500 and maintenance." },
  { name: "actions / brand / footer", type: "ReactNode" },
];
