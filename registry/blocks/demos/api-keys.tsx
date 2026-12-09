import { ApiKeys, DEFAULT_API_KEYS } from "@/registry/blocks/ui/api-keys";

export const layout = "padded";

export default function ApiKeysDemo() {
  return (
    <div className="mx-auto w-full max-w-5xl">
      <ApiKeys />
    </div>
  );
}

export const variants = {
  "Newly minted reveal": () => (
    <div className="mx-auto w-full max-w-5xl">
      <ApiKeys
        defaultMinted={{
          secret: "sk_live_7f4c9a1e0b82d65f3a91c4e820f7b3a1",
          record: {
            id: "key-minted-preview",
            name: "Edge Worker Deploy",
            prefix: "sk_live_",
            last4: "b3a1",
            scopes: ["deployments:read", "deployments:write"],
            status: "active",
            environment: "live",
            createdAt: "Just now",
            lastUsedAt: null,
            expiresAt: "Jul 07, 2026",
          },
        }}
      />
    </div>
  ),
  "Active keys only": () => (
    <div className="mx-auto w-full max-w-5xl">
      <ApiKeys defaultKeys={DEFAULT_API_KEYS.filter((k) => k.status === "active")} />
    </div>
  ),
  Empty: () => (
    <div className="mx-auto w-full max-w-5xl">
      <ApiKeys defaultKeys={[]} />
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
    description: "Optional reveal-once banner state shown above the table.",
  },
  {
    name: "onCreateKey / onRevokeKey",
    type: "(key) => void",
    description: "Lifecycle callbacks when a key is minted or revoked.",
  },
];
