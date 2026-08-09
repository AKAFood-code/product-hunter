import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { StatusBadge, PriorityBadge } from "@/components/dashboard/status-badge";
import { PRODUCT_STATUSES, PRIORITIES } from "@/lib/types";
import type { Product, Seller } from "@/lib/types";
import { Plus } from "lucide-react";

type ProductWithSeller = Product & { sellers: Pick<Seller, "seller_name"> | null };

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    priority?: string;
    q?: string;
    collection?: string;
    tag?: string;
    sort?: string;
  }>;
}) {
  const { status, priority, q, collection, tag, sort } = await searchParams;
  const supabase = await createClient();

  let query = supabase.from("products").select("*, sellers(seller_name)");

  if (sort === "bsr") {
    query = query.order("bsr", { ascending: true, nullsFirst: false });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  if (status) query = query.eq("status", status);
  if (priority) query = query.eq("priority", priority);
  if (q) {
    query = query.or(
      `title.ilike.%${q}%,brand.ilike.%${q}%,asin.ilike.%${q}%,notes.ilike.%${q}%`,
    );
  }
  if (collection) {
    const { data: links } = await supabase
      .from("product_collections")
      .select("product_id")
      .eq("collection_id", collection);
    const ids = (links ?? []).map((l) => l.product_id);
    query = query.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  }
  if (tag) {
    const { data: tagRow } = await supabase
      .from("tags")
      .select("id")
      .eq("name", tag.toLowerCase())
      .maybeSingle();
    const { data: links } = tagRow
      ? await supabase.from("product_tags").select("product_id").eq("tag_id", tagRow.id)
      : { data: [] };
    const ids = (links ?? []).map((l) => l.product_id);
    query = query.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  }

  const { data, error } = await query.limit(200);
  const products = (data ?? []) as unknown as ProductWithSeller[];

  const bsrSortParams = new URLSearchParams();
  if (status) bsrSortParams.set("status", status);
  if (priority) bsrSortParams.set("priority", priority);
  if (q) bsrSortParams.set("q", q);
  if (sort !== "bsr") bsrSortParams.set("sort", "bsr");
  const bsrSortHref = `/dashboard/products?${bsrSortParams.toString()}`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Products</h1>
          <p className="text-sm text-muted-foreground">
            {products.length} product{products.length === 1 ? "" : "s"}
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/products/new">
            <Plus className="size-4" />
            Add Product
          </Link>
        </Button>
      </div>

      <form className="flex flex-wrap gap-3 items-center" method="get">
        {sort && <input type="hidden" name="sort" value={sort} />}
        <Input
          name="q"
          placeholder="Search title, brand, ASIN, notes…"
          defaultValue={q ?? ""}
          className="max-w-xs"
        />
        <Select name="status" defaultValue={status ?? ""} className="max-w-[180px]">
          <option value="">All statuses</option>
          {PRODUCT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace("_", " ")}
            </option>
          ))}
        </Select>
        <Select name="priority" defaultValue={priority ?? ""} className="max-w-[160px]">
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="secondary">
          Filter
        </Button>
        {(status || priority || q) && (
          <Button asChild variant="ghost">
            <Link href="/dashboard/products">Clear</Link>
          </Button>
        )}
      </form>

      {error && (
        <div className="text-sm text-destructive">Failed to load products: {error.message}</div>
      )}

      {products.length === 0 ? (
        <div className="border rounded-lg py-16 text-center text-muted-foreground text-sm">
          No products match these filters.
        </div>
      ) : (
        <div className="border rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground uppercase tracking-wide">
                <th className="p-3 font-medium">Product</th>
                <th className="p-3 font-medium">Price</th>
                <th className="p-3 font-medium">Rating</th>
                <th className="p-3 font-medium">Reviews</th>
                <th className="p-3 font-medium">
                  <Link href={bsrSortHref} className="hover:text-foreground">
                    BSR {sort === "bsr" ? "▲" : ""}
                  </Link>
                </th>
                <th className="p-3 font-medium">Seller</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium">Priority</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b last:border-0 hover:bg-accent/50">
                  <td className="p-3">
                    <Link
                      href={`/dashboard/products/${p.id}`}
                      className="flex items-center gap-3 min-w-0"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.image_url ?? undefined}
                        alt=""
                        className="size-10 rounded object-cover bg-muted shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-medium truncate max-w-[320px]">
                          {p.title ?? "Untitled product"}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {p.brand ?? p.asin ?? "—"}
                        </div>
                      </div>
                    </Link>
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    {p.price != null ? `$${p.price}` : "—"}
                  </td>
                  <td className="p-3 whitespace-nowrap">{p.rating ?? "—"}</td>
                  <td className="p-3 whitespace-nowrap">{p.review_count ?? "—"}</td>
                  <td className="p-3 whitespace-nowrap">
                    {p.bsr != null ? `#${p.bsr.toLocaleString()}` : "—"}
                  </td>
                  <td className="p-3 whitespace-nowrap max-w-[160px] truncate">
                    {p.sellers?.seller_name ?? "—"}
                  </td>
                  <td className="p-3">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="p-3">
                    <PriorityBadge priority={p.priority} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
