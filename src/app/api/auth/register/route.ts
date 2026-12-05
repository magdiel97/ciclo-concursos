import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  checkRateLimit,
  hashPassword,
  logSecurityEvent,
  SESSION_COOKIE_NAME,
  signSessionToken,
  validatePasswordStrength,
} from "@/lib/auth";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nome deve ter no mínimo 2 caracteres.").max(80),
  email: z.string().trim().email("E-mail inválido.").toLowerCase(),
  password: z.string().min(8, "Senha deve ter no mínimo 8 caracteres.").max(128),
  dailyStudyHours: z.number().min(0.5).max(16).optional(),
  weeklyDays: z.number().int().min(1).max(7).optional(),
});

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
  const userAgent = req.headers.get("user-agent") || "unknown";

  const rate = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Muitas tentativas. Tente novamente em ${rate.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados inválidos." },
        { status: 400 }
      );
    }

    const { name, email, password, dailyStudyHours, weeklyDays } = parsed.data;
    const strength = validatePasswordStrength(password);
    if (!strength.valid) {
      return NextResponse.json({ error: strength.message }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Já existe uma conta cadastrada com este e-mail." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        dailyStudyHours: dailyStudyHours ?? 3.0,
        weeklyDays: weeklyDays ?? 6,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        dailyStudyHours: true,
        weeklyDays: true,
      },
    });

    await logSecurityEvent({
      userId: user.id,
      event: "REGISTER",
      ipAddress: ip,
      userAgent,
      details: "Conta criada com hash bcrypt (cost 12)",
    });

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const res = NextResponse.json({ user }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Erro interno ao criar conta." },
      { status: 500 }
    );
  }
}
