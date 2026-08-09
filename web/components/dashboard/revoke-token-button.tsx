"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { revokeExtensionToken } from "@/app/dashboard/settings/actions";

export function RevokeTokenButton({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      className="text-destructive hover:text-destructive"
      onClick={() => startTransition(() => revokeExtensionToken(id))}
    >
      Revoke
    </Button>
  );
}
