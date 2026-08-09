import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Trash2 } from "lucide-react";
import { createCollection, deleteCollection } from "./actions";

export default async function CollectionsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("collections")
    .select("*, product_collections(count)")
    .order("created_at", { ascending: false });

  const collections = (data ?? []) as unknown as {
    id: string;
    name: string;
    description: string | null;
    product_collections: { count: number }[];
  }[];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Collections</h1>
        <p className="text-sm text-muted-foreground">
          Group products by research project — e.g. &ldquo;Turkey Home Products&rdquo; or &ldquo;Q4
          Ideas&rdquo;.
        </p>
      </div>

      <Card className="max-w-md">
        <CardContent className="pt-6">
          <form action={createCollection} className="flex flex-col gap-3">
            <Input name="name" placeholder="Collection name" required />
            <Input name="description" placeholder="Description (optional)" />
            <Button type="submit" className="self-start">
              Create Collection
            </Button>
          </form>
        </CardContent>
      </Card>

      {collections.length === 0 ? (
        <div className="border rounded-lg py-16 text-center text-muted-foreground text-sm">
          No collections yet.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
          {collections.map((c) => (
            <Card key={c.id}>
              <CardContent className="pt-6 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/dashboard/products?collection=${c.id}`}
                    className="font-medium hover:text-primary"
                  >
                    {c.name}
                  </Link>
                  <form action={deleteCollection.bind(null, c.id)}>
                    <Button type="submit" variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive size-7">
                      <Trash2 className="size-3.5" />
                    </Button>
                  </form>
                </div>
                {c.description && (
                  <p className="text-sm text-muted-foreground">{c.description}</p>
                )}
                <span className="text-xs text-muted-foreground">
                  {c.product_collections?.[0]?.count ?? 0} product
                  {(c.product_collections?.[0]?.count ?? 0) === 1 ? "" : "s"}
                </span>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
