import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  logSecurityEvent,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (user) {
    await logSecurityEvent({
      userId: user.id,
      event: "LOGOUT",
      ipAddress:
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1",
      userAgent: req.headers.get("user-agent") || "unknown",
      details: "Sessão encerrada pelo usuário",
    });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
