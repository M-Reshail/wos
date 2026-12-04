import { NextResponse, type NextRequest } from "next/server";
import { getOptionalAuthContext } from "@/lib/auth/session";
import { canSearchAllianceDirectory } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const ctx = await getOptionalAuthContext();
  if (!ctx || !ctx.user.is_active) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawQuery = request.nextUrl.searchParams.get("q") ?? "";
  const query = rawQuery.trim().replace(/[,%()]/g, "");
  const supabase = await createClient();

  let builder = supabase
    .from("player_profiles")
    .select(
      "id, player_name, in_game_id, alliance_name, furnace_level, helios_status, updated_at"
    )
    .order("updated_at", { ascending: false })
    .limit(25);

  if (!canSearchAllianceDirectory(ctx.user.role)) {
    // Players can NEVER search or read other members' records.
    builder = builder.eq("user_id", ctx.user.id);
  }

  if (query.length > 0) {
    builder = builder.or(
      `player_name.ilike.%${query}%,in_game_id.ilike.%${query}%`
    );
  }

  const { data, error } = await builder;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    scope: canSearchAllianceDirectory(ctx.user.role) ? "alliance" : "self",
    members: data ?? [],
  });
}
