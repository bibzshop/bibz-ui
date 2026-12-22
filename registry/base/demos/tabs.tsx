import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";

export default function TabsDemo() {
  return (
    <Tabs defaultValue="account" className="w-full max-w-sm">
      <TabsList>
        <TabsTrigger value="account">Account</TabsTrigger>
        <TabsTrigger value="password">Password</TabsTrigger>
        <TabsTrigger value="billing">Billing</TabsTrigger>
      </TabsList>
      <TabsContent value="account" className="text-sm text-pretty text-muted-foreground">
        Update your name, email and profile photo. Changes apply to every workspace you belong to.
      </TabsContent>
      <TabsContent value="password" className="text-sm text-pretty text-muted-foreground">
        Choose a password of at least 12 characters. You will be signed out of other devices.
      </TabsContent>
      <TabsContent value="billing" className="text-sm text-pretty text-muted-foreground">
        Your Team plan renews on March 3. Invoices are emailed to billing@acme.co.
      </TabsContent>
    </Tabs>
  );
}

const sections = ["Overview", "Analytics", "Reports", "Settings"];

function Row({ variant }: { variant: "line" | "underline" | "pills" | "ghost" }) {
  return (
    <Tabs defaultValue="overview" className="w-full max-w-md">
      <TabsList variant={variant}>
        {sections.map((section) => (
          <TabsTrigger key={section} value={section.toLowerCase()}>
            {section}
          </TabsTrigger>
        ))}
      </TabsList>
      {sections.map((section) => (
        <TabsContent key={section} value={section.toLowerCase()} className="text-sm text-muted-foreground">
          {section} of the last 30 days.
        </TabsContent>
      ))}
    </Tabs>
  );
}

export const variants = {
  Line: () => <Row variant="line" />,
  Underline: () => <Row variant="underline" />,
  Pills: () => <Row variant="pills" />,
  Ghost: () => <Row variant="ghost" />,
  Vertical: () => (
    <Tabs defaultValue="profile" orientation="vertical" className="w-96 max-w-full gap-4">
      <TabsList variant="line">
        <TabsTrigger value="profile">Profile</TabsTrigger>
        <TabsTrigger value="security">Security</TabsTrigger>
        <TabsTrigger value="notifications">Notifications</TabsTrigger>
      </TabsList>
      {["profile", "security", "notifications"].map((value) => (
        <TabsContent key={value} value={value} className="pt-1.5 text-sm text-muted-foreground">
          Your {value} settings.
        </TabsContent>
      ))}
    </Tabs>
  ),
};

export const props = [
  {
    name: "variant",
    type: '"default" | "line" | "underline" | "pills" | "ghost"',
    default: '"default"',
    description: "On TabsList.",
  },
  { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "On TabsList." },
  { name: "orientation", type: '"horizontal" | "vertical"', default: '"horizontal"', description: "On Tabs." },
];
