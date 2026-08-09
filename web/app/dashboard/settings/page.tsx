import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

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
        <CardContent className="pt-6 text-sm text-muted-foreground">
          Chrome extension access tokens will show up here once the extension is built (Phase 3).
        </CardContent>
      </Card>
    </div>
  );
}
