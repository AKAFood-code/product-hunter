import { cn } from "@/lib/utils";
import type { Priority, ProductStatus, SellerStatus } from "@/lib/types";

const statusStyles: Record<string, string> = {
  NEW: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  RESEARCHING: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  TURKEY_MATCH: "bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
  WATCHING: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  PROMISING: "bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
  SHORTLIST: "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
  REJECTED: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
  TESTING: "bg-cyan-50 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300",
  LAUNCHED: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
};

const priorityStyles: Record<Priority, string> = {
  LOW: "bg-muted text-muted-foreground",
  MEDIUM: "bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
  HIGH: "bg-primary/10 text-primary font-semibold",
};

export function StatusBadge({ status }: { status: ProductStatus | SellerStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        statusStyles[status] ?? "bg-muted text-muted-foreground",
      )}
    >
      {status.replace("_", " ")}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        priorityStyles[priority],
      )}
    >
      {priority}
    </span>
  );
}
