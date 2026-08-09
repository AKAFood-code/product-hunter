import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function TagsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("tags")
    .select("*, product_tags(count)")
    .order("name");

  const tags = (data ?? []) as unknown as {
    id: string;
    name: string;
    product_tags: { count: number }[];
  }[];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Tags</h1>
        <p className="text-sm text-muted-foreground">
          Tags are created automatically when you add them to a product. Click one to see
          everything tagged with it.
        </p>
      </div>

      {tags.length === 0 ? (
        <div className="border rounded-lg py-16 text-center text-muted-foreground text-sm">
          No tags yet — add tags from a product&apos;s detail page.
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {tags.map((t) => (
            <Link
              key={t.id}
              href={`/dashboard/products?tag=${encodeURIComponent(t.name)}`}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm hover:border-primary hover:text-primary transition-colors"
            >
              {t.name}
              <span className="text-xs text-muted-foreground">
                {t.product_tags?.[0]?.count ?? 0}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
