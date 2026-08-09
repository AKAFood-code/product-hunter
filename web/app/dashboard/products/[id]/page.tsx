import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { PRODUCT_STATUSES, PRIORITIES } from "@/lib/types";
import type { Seller } from "@/lib/types";
import { ExternalLink, Trash2, Plus } from "lucide-react";
import {
  updateProduct,
  updateMarketData,
  setStatus,
  deleteProduct,
  createSourcingMatch,
  deleteSourcingMatch,
} from "./actions";

export default async function ProductDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ duplicate?: string }>;
}) {
  const { id } = await params;
  const { duplicate } = await searchParams;
  const supabase = await createClient();

  const [{ data: product }, { data: collections }, { data: productTags }, { data: sourcingMatches }] =
    await Promise.all([
      supabase.from("products").select("*, sellers(*)").eq("id", id).maybeSingle(),
      supabase.from("collections").select("id, name").order("name"),
      supabase
        .from("product_tags")
        .select("tags(name)")
        .eq("product_id", id),
      supabase
        .from("sourcing_matches")
        .select("*")
        .eq("us_product_id", id)
        .order("created_at", { ascending: false }),
    ]);

  if (!product) notFound();

  const seller = product.sellers as Seller | null;

  const { data: currentCollection } = await supabase
    .from("product_collections")
    .select("collection_id")
    .eq("product_id", id)
    .maybeSingle();

  const currentTags = (productTags ?? [])
    .map((pt) => (pt.tags as unknown as { name: string } | null)?.name)
    .filter(Boolean)
    .join(", ");

  const boundUpdate = updateProduct.bind(null, id);
  const boundUpdateMarketData = updateMarketData.bind(null, id);
  const boundShortlist = async () => {
    "use server";
    await setStatus(id, "SHORTLIST");
  };
  const boundReject = async () => {
    "use server";
    await setStatus(id, "REJECTED");
  };
  const boundDelete = deleteProduct.bind(null, id);
  const boundCreateSourcingMatch = createSourcingMatch.bind(null, id);

  return (
    <div className="max-w-3xl flex flex-col gap-6">
      {duplicate && (
        <div className="rounded-md bg-accent text-accent-foreground text-sm px-4 py-2">
          This ASIN was already saved — showing the existing product instead of creating a
          duplicate.
        </div>
      )}

      <div className="flex items-start gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image_url ?? undefined}
          alt=""
          className="size-24 rounded-lg object-cover bg-muted shrink-0"
        />
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold leading-tight">
            {product.title ?? "Untitled product"}
          </h1>
          <div className="text-sm text-muted-foreground mt-1 flex flex-wrap gap-x-4 gap-y-1">
            {product.asin && <span>ASIN: {product.asin}</span>}
            {product.brand && <span>Brand: {product.brand}</span>}
            {product.price != null && <span>Price: ${product.price}</span>}
            {product.rating != null && <span>Rating: {product.rating}</span>}
            {product.review_count != null && <span>Reviews: {product.review_count}</span>}
            {product.bsr != null && (
              <span>
                BSR: #{product.bsr.toLocaleString()}
                {product.bsr_category && ` in ${product.bsr_category}`}
              </span>
            )}
          </div>
          {seller && (
            <div className="text-sm mt-1">
              Seller:{" "}
              <Link href={`/dashboard/sellers/${seller.id}`} className="text-primary hover:underline">
                {seller.seller_name ?? "View seller"}
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {product.amazon_url && (
          <Button asChild variant="outline">
            <a href={product.amazon_url} target="_blank" rel="noreferrer">
              <ExternalLink className="size-4" />
              Open on Amazon
            </a>
          </Button>
        )}
        <form action={boundShortlist}>
          <Button type="submit" variant="secondary">
            Add to Shortlist
          </Button>
        </form>
        <form action={boundReject}>
          <Button type="submit" variant="secondary">
            Reject
          </Button>
        </form>
        <form action={boundDelete} className="ml-auto">
          <Button type="submit" variant="ghost" className="text-destructive hover:text-destructive">
            <Trash2 className="size-4" />
            Delete
          </Button>
        </form>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form action={boundUpdateMarketData} className="flex flex-col gap-4">
            <h2 className="text-sm font-semibold">Market Data</h2>
            <p className="text-xs text-muted-foreground -mt-3">
              Update these when you revisit the listing — each save is recorded to price/rank
              history.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="price">Price (USD)</Label>
                <Input id="price" name="price" type="number" step="0.01" defaultValue={product.price ?? ""} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="rating">Rating</Label>
                <Input id="rating" name="rating" type="number" step="0.1" min={0} max={5} defaultValue={product.rating ?? ""} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="review_count">Reviews</Label>
                <Input id="review_count" name="review_count" type="number" defaultValue={product.review_count ?? ""} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="bsr">Best Sellers Rank</Label>
                <Input id="bsr" name="bsr" type="number" defaultValue={product.bsr ?? ""} />
              </div>
              <div className="flex flex-col gap-1.5 col-span-2">
                <Label htmlFor="bsr_category">BSR Category</Label>
                <Input id="bsr_category" name="bsr_category" defaultValue={product.bsr_category ?? ""} placeholder="e.g. Home & Kitchen" />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="secondary">
                Update Market Data
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <form action={boundUpdate} className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="status">Status</Label>
                <Select id="status" name="status" defaultValue={product.status}>
                  {PRODUCT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace("_", " ")}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="priority">Priority</Label>
                <Select id="priority" name="priority" defaultValue={product.priority}>
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="collection_id">Collection</Label>
                <Select
                  id="collection_id"
                  name="collection_id"
                  defaultValue={currentCollection?.collection_id ?? ""}
                >
                  <option value="">None</option>
                  {(collections ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="tags">Tags</Label>
                <Input id="tags" name="tags" defaultValue={currentTags} placeholder="comma, separated" />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" name="notes" rows={5} defaultValue={product.notes ?? ""} />
            </div>
            <div className="flex justify-end">
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3">
        <div>
          <h2 className="font-semibold">Sourcing Matches</h2>
          <p className="text-sm text-muted-foreground">
            Manufacturer/supplier candidates for this product — saved from the Chrome extension
            on non-Amazon pages, or added manually below.
          </p>
        </div>

        {sourcingMatches && sourcingMatches.length > 0 && (
          <div className="flex flex-col gap-2">
            {sourcingMatches.map((m) => (
              <div key={m.id} className="flex items-center gap-3 border rounded-lg p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.image_url ?? undefined}
                  alt=""
                  className="size-12 rounded object-cover bg-muted shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">
                    {m.source_title ?? "Untitled source"}
                  </div>
                  <div className="text-xs text-muted-foreground flex flex-wrap gap-x-3">
                    {m.source_price != null && (
                      <span>
                        {m.source_currency ?? "USD"} {m.source_price}
                      </span>
                    )}
                    {m.source_marketplace && <span>{m.source_marketplace}</span>}
                  </div>
                  {m.notes && <div className="text-xs text-muted-foreground mt-1">{m.notes}</div>}
                </div>
                {m.source_url && (
                  <Button asChild variant="outline" size="sm">
                    <a href={m.source_url} target="_blank" rel="noreferrer">
                      <ExternalLink className="size-3.5" />
                    </a>
                  </Button>
                )}
                <form action={deleteSourcingMatch.bind(null, m.id, id)}>
                  <Button
                    type="submit"
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </form>
              </div>
            ))}
          </div>
        )}

        <Card>
          <CardContent className="pt-6">
            <form action={boundCreateSourcingMatch} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5 col-span-2">
                  <Label htmlFor="source_url">Source URL</Label>
                  <Input id="source_url" name="source_url" type="url" placeholder="https://manufacturer.com/product" />
                </div>
                <div className="flex flex-col gap-1.5 col-span-2">
                  <Label htmlFor="source_title">Title</Label>
                  <Input id="source_title" name="source_title" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="source_price">Price</Label>
                  <Input id="source_price" name="source_price" type="number" step="0.01" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="source_marketplace">Site / Marketplace</Label>
                  <Input id="source_marketplace" name="source_marketplace" placeholder="e.g. manufacturer.com" />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="sourcing_notes">Notes</Label>
                <Textarea id="sourcing_notes" name="notes" rows={3} />
              </div>
              <div className="flex justify-end">
                <Button type="submit" variant="secondary">
                  <Plus className="size-4" />
                  Add Sourcing Match
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
