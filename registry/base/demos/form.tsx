import { useForm } from "react-hook-form";

import { Button } from "@/registry/base/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/registry/base/ui/form";
import { Input } from "@/registry/base/ui/input";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function FormDemo() {
  const form = useForm<{ workspace: string; email: string }>({ defaultValues: { workspace: "", email: "" } });
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(() => {})} noValidate className="grid w-full max-w-sm gap-6">
        <FormField
          control={form.control}
          name="workspace"
          rules={{
            required: "Give the workspace a name.",
            minLength: { value: 2, message: "Two characters at least." },
          }}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Workspace</FormLabel>
              <FormControl>
                <Input placeholder="Atelier Lumen" {...field} />
              </FormControl>
              <FormDescription>Your team sees it in the sidebar.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          rules={{
            required: "We need somewhere to send the invoice.",
            pattern: { value: EMAIL, message: "This does not look like an email." },
          }}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Billing email</FormLabel>
              <FormControl>
                <Input type="email" placeholder="billing@lumen.pt" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="justify-self-start">
          Create the workspace
        </Button>
      </form>
    </Form>
  );
}
