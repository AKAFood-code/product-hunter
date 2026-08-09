import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateExtensionRequest, CORS_HEADERS } from "@/lib/extension-auth";

export const dynamic = "force-dynamic";

const SourcingMatchInput = z.object({
  usProductId: z.string().uuid(),
  sourceUrl: z.string().url().nullable().optional(),
  sourceTitle: z.string().max(500).nullable().optional(),
  sourcePrice: z.number().positive().nullable().optional(),
  sourceMarketplace: z.string().max(200).nullable().optional(),
  imageUrl: z.string().url().nullable().optional(),
  notes: z.string().max(5000).nullable().optional(),
});

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: Request) {
  const auth = await authenticateExtensionRequest(request);
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: CORS_HEADERS });
  }
  const { supabase, userId } = auth;

  const body = await request.json().catch(() => null);
  const parsed = SourcingMatchInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", issues: parsed.error.issues },
      { status: 400, headers: CORS_HEADERS },
    );
  }
  const input = parsed.data;

  // Verify the target product actually belongs to this user before linking —
  // usProductId comes from the client and must not let one account attach
  // matches to another user's product.
  const { data: product } = await supabase
    .from("products")
    .select("id")
    .eq("id", input.usProductId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!product) {
    return NextResponse.json(
      { error: "Product not found" },
      { status: 404, headers: CORS_HEADERS },
    );
  }

  const { data: match, error } = await supabase
    .from("sourcing_matches")
    .insert({
      user_id: userId,
      us_product_id: input.usProductId,
      source_url: input.sourceUrl ?? null,
      source_title: input.sourceTitle ?? null,
      source_price: input.sourcePrice ?? null,
      source_marketplace: input.sourceMarketplace ?? null,
      image_url: input.imageUrl ?? null,
      notes: input.notes ?? null,
    })
    .select("id")
    .single();

  if (error || !match) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to save sourcing match" },
      { status: 500, headers: CORS_HEADERS },
    );
  }

  return NextResponse.json({ success: true, sourcingMatchId: match.id }, { headers: CORS_HEADERS });
}
