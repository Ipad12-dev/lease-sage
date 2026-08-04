import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Server client that reads the current user session from cookies.
 * Use in Server Components and Route Handlers.
 */
export async function createServerSupabase() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // The `createServerClient` method can only be called from a Server Component
            // or Route Handler. If this is called in the proxy (middleware), it will
            // throw. Middleware sets cookies separately via the response. This is fine.
          }
        },
      },
    }
  );
}