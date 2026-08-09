import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { GenerateTokenForm } from "@/components/dashboard/generate-token-form";
import { RevokeTokenButton } from "@/components/dashboard/revoke-token-button";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: tokens } = await supabase
    .from("extension_tokens")
    .select("id, name, created_at, last_used_at, revoked_at")
    .order("created_at", { ascending: false });

  return (
    <div className="max-w-2xl flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      </div>

      <Card>
        <CardContent className="pt-6 flex flex-col gap-1">
          <span className="text-sm text-muted-foreground">Signed in as</span>
          <span className="font-medium">{user?.email}</span>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6 flex flex-col gap-4">
          <div>
            <h2 className="font-semibold">Chrome Extension Access Tokens</h2>
            <p className="text-sm text-muted-foreground">
              Generate a token, paste it once into the extension&apos;s options page. The
              extension never sees your password or the Supabase service key — only this token.
            </p>
          </div>
          <GenerateTokenForm />

          {tokens && tokens.length > 0 && (
            <div className="flex flex-col divide-y border rounded-md">
              {tokens.map((t) => (
                <div key={t.id} className="flex items-center justify-between px-3 py-2 text-sm">
                  <div>
                    <div className="font-medium">{t.name ?? "Unnamed token"}</div>
                    <div className="text-xs text-muted-foreground">
                      Created {new Date(t.created_at).toLocaleDateString()}
                      {t.last_used_at &&
                        ` · Last used ${new Date(t.last_used_at).toLocaleDateString()}`}
                      {t.revoked_at && " · Revoked"}
                    </div>
                  </div>
                  {!t.revoked_at && <RevokeTokenButton id={t.id} />}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
