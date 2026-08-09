import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge, PriorityBadge } from "@/components/dashboard/status-badge";
import { SELLER_STATUSES, PRIORITIES } from "@/lib/types";
import type { Product } from "@/lib/types";
import { ExternalLink, Trash2 } from "lucide-react";
import { updateSeller, deleteSeller } from "./actions";

export default async function SellerDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ duplicate?: string }>;
}) {
  const { id } = await params;
  const { duplicate } = await searchParams;
  const supabase = await createClient();

  const [{ data: seller }, { data: products }] = await Promise.all([
    supabase.from("sellers").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("products")
      .select("*")
      .eq("seller_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (!seller) notFound();

  const productList = (products ?? []) as Product[];
  const counts = productList.reduce(
    (acc, p) => {
      acc[p.status] = (acc[p.status] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  const boundUpdate = updateSeller.bind(null, id);
  const boundDelete = deleteSeller.bind(null, id);

  return (
    <div className="max-w-3xl flex flex-col gap-6">
      {duplicate && (
        <div className="rounded-md bg-accent text-accent-foreground text-sm px-4 py-2">
          This seller URL was already saved — showing the existing seller instead of creating a
          duplicate.
        </div>
      )}

      <div>
        <h1 className="text-xl font-semibold">{seller.seller_name ?? "Unnamed seller"}</h1>
        {seller.storefront_name && (
          <div className="text-sm text-muted-foreground">{seller.storefront_name}</div>
        )}
        <div className="text-sm text-muted-foreground mt-1 flex flex-wrap gap-x-4 gap-y-1">
          {seller.country && <span>Country: {seller.country}</span>}
          <span>Products Saved: {productList.length}</span>
          {Object.entries(counts).map(([status, count]) => (
            <span key={status}>
              {status.replace("_", " ")}: {count}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {seller.seller_url && (
          <Button asChild variant="outline">
            <a href={seller.seller_url} target="_blank" rel="noreferrer">
              <ExternalLink className="size-4" />
              Open Seller Page
            </a>
          </Button>
        )}
        {seller.storefront_url && (
          <Button asChild variant="outline">
            <a href={seller.storefront_url} target="_blank" rel="noreferrer">
              <ExternalLink className="size-4" />
              Open Storefront
            </a>
          </Button>
        )}
        <form action={boundDelete} className="ml-auto">
          <Button type="submit" variant="ghost" className="text-destructive hover:text-destructive">
            <Trash2 className="size-4" />
            Delete
          </Button>
        </form>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form action={boundUpdate} className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="status">Status</Label>
                <Select id="status" name="status" defaultValue={seller.status}>
                  {SELLER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace("_", " ")}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="priority">Priority</Label>
                <Select id="priority" name="priority" defaultValue={seller.priority}>
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" name="notes" rows={4} defaultValue={seller.notes ?? ""} />
            </div>
            <div className="flex justify-end">
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div>
        <h2 className="font-semibold mb-3">Products from this seller</h2>
        {productList.length === 0 ? (
          <div className="border rounded-lg py-12 text-center text-muted-foreground text-sm">
            No products saved from this seller yet.
          </div>
        ) : (
          <div className="flex flex-col border rounded-lg divide-y">
            {productList.map((p) => (
              <Link
                key={p.id}
                href={`/dashboard/products/${p.id}`}
                className="flex items-center gap-3 p-3 hover:bg-accent/50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.image_url ?? undefined}
                  alt=""
                  className="size-10 rounded object-cover bg-muted shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{p.title ?? "Untitled product"}</div>
                  <div className="text-xs text-muted-foreground">
                    {p.price != null ? `$${p.price}` : "—"}
                  </div>
                </div>
                <StatusBadge status={p.status} />
                <PriorityBadge priority={p.priority} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
