import { createClient } from "@/lib/supabase/server";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { PRIORITIES } from "@/lib/types";
import { createProduct } from "./actions";

export default async function NewProductPage() {
  const supabase = await createClient();
  const { data: collections } = await supabase
    .from("collections")
    .select("id, name")
    .order("name");

  return (
    <div className="max-w-2xl flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Add Product</h1>
        <p className="text-sm text-muted-foreground">
          Manually save a product. The Chrome extension will fill this in automatically later —
          for now, paste in what you found on Amazon.
        </p>
      </div>

      <form action={createProduct} className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Title" name="title" className="col-span-2" required />
          <Field label="ASIN" name="asin" placeholder="B0XXXXXXXX" />
          <Field label="Amazon URL" name="amazon_url" type="url" placeholder="https://amazon.com/dp/..." />
          <Field label="Brand" name="brand" />
          <Field label="Category" name="category" />
          <Field label="Image URL" name="image_url" type="url" className="col-span-2" />
          <Field label="Price (USD)" name="price" type="number" step="0.01" />
          <Field label="Rating" name="rating" type="number" step="0.1" min={0} max={5} />
          <Field label="Review Count" name="review_count" type="number" />
          <Field label="Best Sellers Rank" name="bsr" type="number" placeholder="e.g. 1234" />
          <Field label="BSR Category" name="bsr_category" placeholder="e.g. Home & Kitchen" />
        </div>

        <div className="border-t pt-4 grid grid-cols-2 gap-4">
          <Field label="Seller Name" name="seller_name" />
          <Field label="Seller URL" name="seller_url" type="url" />
        </div>

        <div className="border-t pt-4 grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="priority">Priority</Label>
            <Select id="priority" name="priority" defaultValue="MEDIUM">
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="collection_id">Collection</Label>
            <Select id="collection_id" name="collection_id" defaultValue="">
              <option value="">None</option>
              {(collections ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <Field
            label="Tags"
            name="tags"
            placeholder="comma, separated, tags"
            className="col-span-2"
          />
          <div className="flex flex-col gap-1.5 col-span-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" name="notes" rows={4} />
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button type="submit">Save Product</Button>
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
