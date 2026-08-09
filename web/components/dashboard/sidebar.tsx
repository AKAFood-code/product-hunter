"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Package,
  Store,
  FolderOpen,
  Tag,
  Settings,
} from "lucide-react";

type NavItem = {
  label: string;
  href: string;
  icon?: React.ComponentType<{ className?: string }>;
};

type NavSection = {
  heading?: string;
  items: NavItem[];
};

const sections: NavSection[] = [
  {
    items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    heading: "Products",
    items: [
      { label: "All Products", href: "/dashboard/products" },
      { label: "New", href: "/dashboard/products?status=NEW" },
      { label: "Researching", href: "/dashboard/products?status=RESEARCHING" },
      { label: "Shortlist", href: "/dashboard/products?status=SHORTLIST" },
      { label: "Rejected", href: "/dashboard/products?status=REJECTED" },
      { label: "Testing", href: "/dashboard/products?status=TESTING" },
    ],
  },
  {
    heading: "Sellers",
    items: [{ label: "All Sellers", href: "/dashboard/sellers", icon: Store }],
  },
  {
    heading: "Organize",
    items: [
      { label: "Collections", href: "/dashboard/collections", icon: FolderOpen },
      { label: "Tags", href: "/dashboard/tags", icon: Tag },
    ],
  },
  {
    items: [{ label: "Settings", href: "/dashboard/settings", icon: Settings }],
  },
];

function isActive(pathname: string, search: string, href: string) {
  const [hrefPath, hrefQuery] = href.split("?");
  if (pathname !== hrefPath) return false;
  if (!hrefQuery) return search === "";
  const hrefParams = new URLSearchParams(hrefQuery);
  const currentParams = new URLSearchParams(search);
  for (const [key, value] of hrefParams) {
    if (currentParams.get(key) !== value) return false;
  }
  return true;
}

export function Sidebar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();

  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col border-r bg-background h-svh sticky top-0">
      <div className="flex items-center gap-2 px-5 h-16 border-b">
        <Package className="size-5 text-primary" />
        <span className="font-semibold tracking-tight">Product Hunter</span>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-5">
        {sections.map((section, i) => (
          <div key={i} className="flex flex-col gap-1">
            {section.heading && (
              <div className="px-3 mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {section.heading}
              </div>
            )}
            {section.items.map((item) => {
              const active = isActive(pathname, search, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors",
                    active
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-foreground/80 hover:bg-accent hover:text-accent-foreground",
                  )}
                >
                  {Icon && <Icon className="size-4" />}
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
