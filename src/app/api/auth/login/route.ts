import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/app");

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  const url = new URL(next, req.nextUrl.origin);
  if (error) {
    url.pathname = "/login";
    url.searchParams.set("error", "Invalid email or password.");
    return NextResponse.redirect(url);
  }
  return NextResponse.redirect(url);
}