import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  checkRateLimit,
  logSecurityEvent,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().trim().email("E-mail inválido.").toLowerCase(),
  password: z.string().min(1, "Informe sua senha."),
});

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
  const userAgent = req.headers.get("user-agent") || "unknown";

  const rate = checkRateLimit(`login:${ip}`, 15, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Muitas tentativas de login. Aguarde ${rate.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "E-mail ou senha inválidos." },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      await logSecurityEvent({
        event: "LOGIN_FAILED",
        ipAddress: ip,
        userAgent,
        details: `Tentativa com e-mail não cadastrado: ${email}`,
      });
      return NextResponse.json(
        { error: "Credenciais inválidas." },
        { status: 401 }
      );
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minsLeft = Math.ceil(
        (user.lockedUntil.getTime() - Date.now()) / 60000
      );
      return NextResponse.json(
        {
          error: `Conta temporariamente bloqueada por segurança. Tente novamente em ${minsLeft} min.`,
        },
        { status: 423 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      const attempts = user.failedLoginAttempts + 1;
      const shouldLock = attempts >= 5;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: shouldLock ? 0 : attempts,
          lockedUntil: shouldLock
            ? new Date(Date.now() + 15 * 60 * 1000)
            : null,
        },
      });

      await logSecurityEvent({
        userId: user.id,
        event: shouldLock ? "ACCOUNT_LOCKED" : "LOGIN_FAILED",
        ipAddress: ip,
        userAgent,
        details: shouldLock
          ? "Conta bloqueada por 15 min após 5 falhas consecutivas"
          : `Senha incorreta (${attempts}/5)`,
      });

      return NextResponse.json(
        {
          error: shouldLock
            ? "Muitas tentativas incorretas. Conta bloqueada por 15 minutos."
            : "Credenciais inválidas.",
        },
        { status: shouldLock ? 423 : 401 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    });

    await logSecurityEvent({
      userId: user.id,
      event: "LOGIN_SUCCESS",
      ipAddress: ip,
      userAgent,
      details: "Autenticação JWT bem-sucedida",
    });

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        dailyStudyHours: user.dailyStudyHours,
        weeklyDays: user.weeklyDays,
      },
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Erro interno ao autenticar." },
      { status: 500 }
    );
  }
}
