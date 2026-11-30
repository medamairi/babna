import { NextResponse, type NextRequest } from "next/server";
import { getSupabase } from "@/lib/supabase/server";

/** Magic link and Google sign-in land here with a one-time code to exchange for a session. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/fr/compte";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/fr/compte";
  const supabase = await getSupabase();
  if (supabase && code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }
  return NextResponse.redirect(new URL(`/fr/connexion?error=callback`, origin));
}
