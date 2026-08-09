import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { PRIORITIES } from "@/lib/types";
import { createSeller } from "./actions";

export default function NewSellerPage() {
  return (
    <div className="max-w-2xl flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Add Seller</h1>
        <p className="text-sm text-muted-foreground">
          Manually save a seller/storefront you found on Amazon.
        </p>
      </div>

      <form action={createSeller} className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Seller Name" name="seller_name" required />
          <Field label="Country" name="country" />
          <Field label="Seller URL" name="seller_url" type="url" className="col-span-2" />
          <Field label="Storefront Name" name="storefront_name" />
          <Field label="Storefront URL" name="storefront_url" type="url" />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="priority">Priority</Label>
          <Select id="priority" name="priority" defaultValue="MEDIUM" className="max-w-[200px]">
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="notes">Notes</Label>
          <Textarea id="notes" name="notes" rows={4} />
        </div>

        <div className="flex justify-end">
          <Button type="submit">Save Seller</Button>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  name,
  className,
  ...props
}: {
  label: string;
  name: string;
  className?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} {...props} />
    </div>
  );
}
