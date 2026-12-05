import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "ciclogov_session";

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    "ciclogov-dev-super-secret-key-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function validatePasswordStrength(password: string): {
  valid: boolean;
  message?: string;
} {
  if (password.length < 8) {
    return {
      valid: false,
      message: "A senha deve ter no mínimo 8 caracteres.",
    };
  }
  if (!/[A-Z]/.test(password)) {
    return {
      valid: false,
      message: "A senha deve conter pelo menos uma letra maiúscula.",
    };
  }
  if (!/[a-z]/.test(password)) {
    return {
      valid: false,
      message: "A senha deve conter pelo menos uma letra minúscula.",
    };
  }
  if (!/[0-9!@#$%^&*(),.?":{}|<>]/.test(password)) {
    return {
      valid: false,
      message: "A senha deve conter pelo menos um número ou símbolo.",
    };
  }
  return { valid: true };
}

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: string;
}

export async function signSessionToken(
  payload: SessionPayload
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.userId || !payload.email) return null;
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      name: String(payload.name ?? ""),
      role: String(payload.role ?? "USER"),
    };
  } catch {
    return null;
  }
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      dailyStudyHours: true,
      weeklyDays: true,
      createdAt: true,
    },
  });

  return user;
}

// In-memory rate limiter for brute-force protection
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  maxAttempts = 10,
  windowMs = 15 * 60 * 1000
): { allowed: boolean; remaining: number; retryAfterSeconds?: number } {
  const now = Date.now();
  const entry = rateLimitStore.get(key);

  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxAttempts - 1 };
  }

  if (entry.count >= maxAttempts) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
    };
  }

  entry.count += 1;
  return { allowed: true, remaining: maxAttempts - entry.count };
}

export async function logSecurityEvent(params: {
  userId?: string | null;
  event: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  details?: string | null;
}) {
  try {
    await prisma.securityLog.create({
      data: {
        userId: params.userId ?? null,
        event: params.event,
        ipAddress: params.ipAddress ?? "unknown",
        userAgent: params.userAgent ?? "unknown",
        details: params.details ?? null,
      },
    });
  } catch (err) {
    console.error("Failed to write security log:", err);
  }
}
