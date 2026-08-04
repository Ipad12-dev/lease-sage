import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const url = new URL("/app", req.nextUrl.origin);
  if (!email || !password) {
    url.pathname = "/register";
    url.searchParams.set("error", "Email and password are required.");
    return NextResponse.redirect(url);
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${req.nextUrl.origin}/app`,
    },
  });

  if (error) {
    url.pathname = "/register";
    url.searchParams.set("error", error.message);
    return NextResponse.redirect(url);
  }

  // Confirmation email may be required depending on Supabase settings.
  // Redirect to a "check your email" page.
  const confirmUrl = new URL("/check-email", req.nextUrl.origin);
  return NextResponse.redirect(confirmUrl);
}