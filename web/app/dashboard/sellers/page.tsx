import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { StatusBadge, PriorityBadge } from "@/components/dashboard/status-badge";
import { Plus } from "lucide-react";
import type { Seller } from "@/lib/types";

export default async function SellersPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sellers")
    .select("*, products(count)")
    .order("created_at", { ascending: false });

  const sellers = (data ?? []) as unknown as (Seller & { products: { count: number }[] })[];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Sellers</h1>
          <p className="text-sm text-muted-foreground">
            {sellers.length} seller{sellers.length === 1 ? "" : "s"}
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/sellers/new">
            <Plus className="size-4" />
            Add Seller
          </Link>
        </Button>
      </div>

      {error && <div className="text-sm text-destructive">Failed to load sellers: {error.message}</div>}

      {sellers.length === 0 ? (
        <div className="border rounded-lg py-16 text-center text-muted-foreground text-sm">
          No sellers saved yet.
        </div>
      ) : (
        <div className="border rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground uppercase tracking-wide">
                <th className="p-3 font-medium">Seller</th>
                <th className="p-3 font-medium">Country</th>
                <th className="p-3 font-medium">Products Saved</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium">Priority</th>
              </tr>
            </thead>
            <tbody>
              {sellers.map((s) => (
                <tr key={s.id} className="border-b last:border-0 hover:bg-accent/50">
                  <td className="p-3">
                    <Link href={`/dashboard/sellers/${s.id}`} className="font-medium hover:text-primary">
                      {s.seller_name ?? "Unnamed seller"}
                    </Link>
                    {s.storefront_name && (
                      <div className="text-xs text-muted-foreground">{s.storefront_name}</div>
                    )}
                  </td>
                  <td className="p-3 whitespace-nowrap">{s.country ?? "—"}</td>
                  <td className="p-3 whitespace-nowrap">{s.products?.[0]?.count ?? 0}</td>
                  <td className="p-3">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="p-3">
                    <PriorityBadge priority={s.priority} />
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
