import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { applyProductFilters } from "@/lib/product-filters";
import type { Product, Seller } from "@/lib/types";

export const dynamic = "force-dynamic";

type ExportRow = Product & { sellers: Pick<Seller, "seller_name"> | null };

function csvValue(value: unknown): string {
  if (value == null) return "";
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const COLUMNS = [
  "ASIN",
  "Title",
  "Amazon URL",
  "Price",
  "Rating",
  "Reviews",
  "BSR",
  "BSR Category",
  "Brand",
  "Seller",
  "Category",
  "Status",
  "Priority",
  "Tags",
  "Notes",
  "Date Saved",
] as const;

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const status = url.searchParams.get("status") ?? undefined;
  const priority = url.searchParams.get("priority") ?? undefined;
  const q = url.searchParams.get("q") ?? undefined;
  const collection = url.searchParams.get("collection") ?? undefined;
  const tag = url.searchParams.get("tag") ?? undefined;

  let query = supabase
    .from("products")
    .select("*, sellers(seller_name)")
    .order("created_at", { ascending: false });

  ({ query } = await applyProductFilters(supabase, query, { status, priority, q, collection, tag }));

  const { data, error } = await query.limit(5000);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  const products = (data ?? []) as unknown as ExportRow[];

  const productIds = products.map((p) => p.id);
  const tagsByProduct = new Map<string, string[]>();
  if (productIds.length) {
    const { data: productTags } = await supabase
      .from("product_tags")
      .select("product_id, tags(name)")
      .in("product_id", productIds);
    for (const row of productTags ?? []) {
      const name = (row.tags as unknown as { name: string } | null)?.name;
      if (!name) continue;
      const list = tagsByProduct.get(row.product_id) ?? [];
      list.push(name);
      tagsByProduct.set(row.product_id, list);
    }
  }

  const lines = [COLUMNS.join(",")];
  for (const p of products) {
    const row = [
      p.asin,
      p.title,
      p.amazon_url,
      p.price,
      p.rating,
      p.review_count,
      p.bsr,
      p.bsr_category,
      p.brand,
      p.sellers?.seller_name,
      p.category,
      p.status,
      p.priority,
      (tagsByProduct.get(p.id) ?? []).join("; "),
      p.notes,
      new Date(p.created_at).toISOString().split("T")[0],
    ];
    lines.push(row.map(csvValue).join(","));
  }

  const csv = lines.join("\r\n");
  const filename = `product-hunter-export-${new Date().toISOString().split("T")[0]}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
