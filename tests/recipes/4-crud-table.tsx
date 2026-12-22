/**
 * CRUD table screen: search, sort, filter, inline edit, delete, create in a dialog
 * Add: data-table dialog field input button
 * Describe the columns once with `defineGrid`; the table builds search, filters, editors and bulk delete from it. A dialog is a header, a `DialogBody` that scrolls, and a footer. Server data: pass `fetcher` instead of `data`.
 */
import * as React from "react";
import { Button } from "@/registry/base/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/registry/base/ui/dialog";
import { Field, FieldLabel } from "@/registry/base/ui/field";
import { Input } from "@/registry/base/ui/input";
import { Plus } from "@/registry/core/lib/icons";
import { DataTable } from "@/registry/data/ui/data-table/data-table";
import { defineGrid } from "@/registry/data/ui/data-table/types";

interface Customer {
  id: string;
  name: string;
  plan: "free" | "pro";
  seats: number;
}

const grid = defineGrid<Customer>({
  id: "customers",
  columns: {
    name: { type: "text", label: "Name", sort: true, search: true, edit: true },
    plan: {
      type: "enum",
      label: "Plan",
      filter: true,
      edit: true,
      options: [
        { value: "free", label: "Free", color: "grey" },
        { value: "pro", label: "Pro", color: "green" },
      ],
    },
    seats: { type: "number", label: "Seats", sort: true, edit: true },
  },
  ops: { update: true, delete: true },
  pageSize: 20,
});

export default function CustomersScreen() {
  const [rows, setRows] = React.useState<Customer[]>([{ id: "c1", name: "Acme", plan: "pro", seats: 12 }]);
  const [open, setOpen] = React.useState(false);
  return (
    <DataTable
      profile={grid}
      data={rows}
      searchable
      selectable
      onUpdate={async (id, field, value) =>
        setRows((all) => all.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
      }
      onDelete={async (ids) => setRows((all) => all.filter((r) => !ids.includes(r.id)))}
      actions={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus /> New customer
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form
              className="contents"
              onSubmit={(e) => {
                e.preventDefault();
                const name = String(new FormData(e.currentTarget).get("name"));
                setRows((all) => [...all, { id: crypto.randomUUID(), name, plan: "free", seats: 1 }]);
                setOpen(false);
              }}
            >
              <DialogHeader>
                <DialogTitle>New customer</DialogTitle>
              </DialogHeader>
              <DialogBody>
                <Field>
                  <FieldLabel htmlFor="customer-name">Name</FieldLabel>
                  <Input id="customer-name" name="name" autoComplete="organization" required />
                </Field>
              </DialogBody>
              <DialogFooter>
                <Button type="submit">Create</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      }
    />
  );
}
