import { NextResponse, type NextRequest } from "next/server";
import { sessionClient } from "@/lib/session";

/** Memperbarui sesi admin yang hampir habis. Pemeriksaan hak akses ada di requireAdmin(). */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const db = sessionClient({
    getAll: () => request.cookies.getAll(),
    setAll: (list) => {
      for (const { name, value } of list) request.cookies.set(name, value);
      response = NextResponse.next({ request });
      for (const { name, value, options } of list) response.cookies.set(name, value, options);
    },
  });
  await db.auth.getUser();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: "/admin/:path*" };
