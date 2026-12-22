import { ApiKeys } from "@/registry/blocks/ui/api-keys";

export const layout = "padded";

export default function ApiKeysDemo() {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <ApiKeys />
    </div>
  );
}

export const variants = {
  "Shown once": () => (
    <div className="mx-auto w-full max-w-3xl">
      <ApiKeys
        defaultMinted={{
          secret: "sk_live_7f4c9a1e0b82d65f3a91c4e820f7b3a1",
          record: {
            id: "key-minted-preview",
            name: "Edge worker deploy",
            prefix: "sk_live_",
            last4: "b3a1",
            scopes: ["deployments:read", "deployments:write"],
            status: "active",
            environment: "live",
            createdAt: "Just now",
            lastUsedAt: null,
            expiresAt: "Mar 22, 2027",
          },
        }}
      />
    </div>
  ),
  Empty: () => (
    <div className="mx-auto w-full max-w-3xl">
      <ApiKeys defaultKeys={[]} />
    </div>
  ),
  Loading: () => (
    <div className="mx-auto w-full max-w-3xl">
      <ApiKeys loading />
    </div>
  ),
  Error: () => (
    <div className="mx-auto w-full max-w-3xl">
      <ApiKeys error="The server took too long to answer." onRetry={() => {}} />
    </div>
  ),
};

export const props = [
  {
    name: "keys / defaultKeys",
    type: "ApiKeyRecord[]",
    default: "DEFAULT_API_KEYS",
    description: "Controlled or initial list of API credential records.",
  },
  {
    name: "onKeysChange",
    type: "(keys: ApiKeyRecord[]) => void",
    description: "Fires when keys are added, revoked, or removed.",
  },
  {
    name: "availableScopes",
    type: "ApiKeyScopeOption[]",
    default: "DEFAULT_API_KEY_SCOPES",
    description: "Permission scopes selectable in the create-key dialog.",
  },
  {
    name: "defaultMinted",
    type: "MintedApiKey | null",
    default: "null",
    description: "The key shown once, above the list.",
  },
  {
    name: "onCreateKey / onRevokeKey",
    type: "(key) => void",
    description: "Lifecycle callbacks when a key is minted or revoked.",
  },
  { name: "loading", type: "boolean", description: "Skeleton rows instead of the list." },
  {
    name: "error / onRetry",
    type: "ReactNode / () => void",
    description: "Said instead of the list, with “Try again”.",
  },
];
