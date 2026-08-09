import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateExtensionRequest, CORS_HEADERS } from "@/lib/extension-auth";

export const dynamic = "force-dynamic";

const SellerInput = z.object({
  sellerName: z.string().max(200).nullable().optional(),
  sellerUrl: z.string().url().nullable().optional(),
  sellerExternalId: z.string().max(100).nullable().optional(),
  storefrontName: z.string().max(200).nullable().optional(),
  storefrontUrl: z.string().url().nullable().optional(),
  country: z.string().max(100).nullable().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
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
  const parsed = SellerInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", issues: parsed.error.issues },
      { status: 400, headers: CORS_HEADERS },
    );
  }
  const input = parsed.data;
  const marketplace = "amazon_us";

  let existingSeller: { id: string } | null = null;
  if (input.sellerExternalId || input.sellerUrl) {
    let query = supabase.from("sellers").select("id").eq("user_id", userId).eq("marketplace", marketplace);
    query = input.sellerExternalId
      ? query.eq("seller_external_id", input.sellerExternalId)
      : query.eq("seller_url", input.sellerUrl as string);
    const { data } = await query.maybeSingle();
    existingSeller = data;
  }

  let sellerId: string;
  let alreadyExisted = false;

  if (existingSeller) {
    alreadyExisted = true;
    sellerId = existingSeller.id;
    const update: Record<string, unknown> = {};
    if (input.sellerName != null) update.seller_name = input.sellerName;
    if (input.storefrontName != null) update.storefront_name = input.storefrontName;
    if (input.storefrontUrl != null) update.storefront_url = input.storefrontUrl;
    if (input.country != null) update.country = input.country;
    if (Object.keys(update).length > 0) {
      await supabase.from("sellers").update(update).eq("id", sellerId);
    }
  } else {
    const { data: newSeller, error } = await supabase
      .from("sellers")
      .insert({
        user_id: userId,
        marketplace,
        seller_name: input.sellerName ?? null,
        seller_url: input.sellerUrl ?? null,
        seller_external_id: input.sellerExternalId ?? null,
        storefront_name: input.storefrontName ?? null,
        storefront_url: input.storefrontUrl ?? null,
        country: input.country ?? null,
        priority: input.priority ?? "MEDIUM",
        notes: input.notes ?? null,
      })
      .select("id")
      .single();

    if (error || !newSeller) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to save seller" },
        { status: 500, headers: CORS_HEADERS },
      );
    }
    sellerId = newSeller.id;
  }

  return NextResponse.json({ success: true, sellerId, alreadyExisted }, { headers: CORS_HEADERS });
}
