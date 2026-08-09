"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createExtensionToken } from "@/app/dashboard/settings/actions";

export function GenerateTokenForm() {
  const [name, setName] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (token) {
    return (
      <div className="flex flex-col gap-2">
        <div className="text-sm text-muted-foreground">
          Copy this now — you won&apos;t be able to see it again. Paste it into the Chrome
          extension&apos;s options page.
        </div>
        <code className="block rounded-md bg-muted p-3 text-sm break-all select-all">{token}</code>
        <Button variant="secondary" onClick={() => setToken(null)} className="self-start">
          Done
        </Button>
      </div>
    );
  }

  return (
    <div className="flex gap-2">
      <Input
        placeholder="Token name (e.g. MacBook Chrome)"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <Button
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const raw = await createExtensionToken(name);
            setToken(raw);
            setName("");
          })
        }
      >
        Generate Token
      </Button>
    </div>
  );
}
