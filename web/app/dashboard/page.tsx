import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PriorityBadge, StatusBadge } from "@/components/dashboard/status-badge";
import type { Product } from "@/lib/types";

async function getStats() {
  const supabase = await createClient();

  const [
    { count: productsCount },
    { count: sellersCount },
    { count: shortlistCount },
    { count: researchingCount },
    { count: rejectedCount },
    recentProducts,
    highPriorityProducts,
  ] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }),
    supabase.from("sellers").select("*", { count: "exact", head: true }),
    supabase
      .from("products")
      .select("*", { count: "exact", head: true })
      .eq("status", "SHORTLIST"),
    supabase
      .from("products")
      .select("*", { count: "exact", head: true })
      .eq("status", "RESEARCHING"),
    supabase
      .from("products")
      .select("*", { count: "exact", head: true })
      .eq("status", "REJECTED"),
    supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("products")
      .select("*")
      .eq("priority", "HIGH")
      .neq("status", "REJECTED")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  return {
    productsCount,
    sellersCount,
    shortlistCount,
    researchingCount,
    rejectedCount,
    recentProducts: (recentProducts.data ?? []) as Product[],
    highPriorityProducts: (highPriorityProducts.data ?? []) as Product[],
  };
}

function StatCard({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link href={href}>
      <Card className="hover:border-primary/50 transition-colors">
        <CardContent className="pt-6">
          <div className="text-3xl font-bold tabular-nums">{value}</div>
          <div className="text-sm text-muted-foreground mt-1">{label}</div>
        </CardContent>
      </Card>
    </Link>
  );
}

function ProductRow({ product }: { product: Product }) {
  return (
    <Link
      href={`/dashboard/products/${product.id}`}
      className="flex items-center gap-3 py-2 px-2 -mx-2 rounded-md hover:bg-accent"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={product.image_url ?? undefined}
        alt=""
        className="size-10 rounded object-cover bg-muted shrink-0"
      />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium truncate">
          {product.title ?? "Untitled product"}
        </div>
        <div className="text-xs text-muted-foreground">
          {product.price != null ? `$${product.price}` : "—"}
        </div>
      </div>
      <StatusBadge status={product.status} />
      <PriorityBadge priority={product.priority} />
    </Link>
  );
}

export default async function DashboardPage() {
  const stats = await getStats();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Overview of what you&apos;ve saved and where it stands.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatCard label="Products Saved" value={stats.productsCount ?? 0} href="/dashboard/products" />
        <StatCard label="Sellers Saved" value={stats.sellersCount ?? 0} href="/dashboard/sellers" />
        <StatCard label="Shortlist" value={stats.shortlistCount ?? 0} href="/dashboard/products?status=SHORTLIST" />
        <StatCard label="Researching" value={stats.researchingCount ?? 0} href="/dashboard/products?status=RESEARCHING" />
        <StatCard label="Rejected" value={stats.rejectedCount ?? 0} href="/dashboard/products?status=REJECTED" />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recently Saved</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.recentProducts.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="flex flex-col">
                {stats.recentProducts.map((p) => (
                  <ProductRow key={p.id} product={p} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">High Priority Products</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.highPriorityProducts.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="flex flex-col">
                {stats.highPriorityProducts.map((p) => (
                  <ProductRow key={p.id} product={p} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-sm text-muted-foreground py-6 text-center">
      Nothing here yet.{" "}
      <Link href="/dashboard/products/new" className="text-primary hover:underline">
        Add a product
      </Link>{" "}
      to get started.
    </div>
  );
}
