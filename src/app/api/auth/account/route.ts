import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getSessionUser,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const deleteSchema = z.object({
  password: z.string().min(1, "Informe sua senha para confirmar a exclusão."),
  confirmation: z.literal("EXCLUIR"),
});

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = deleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "Digite EXCLUIR e informe sua senha atual para confirmar a exclusão permanente.",
        },
        { status: 400 }
      );
    }

    const fullUser = await prisma.user.findUnique({ where: { id: user.id } });
    if (!fullUser) {
      return NextResponse.json(
        { error: "Usuário não encontrado." },
        { status: 404 }
      );
    }

    const valid = await verifyPassword(
      parsed.data.password,
      fullUser.passwordHash
    );
    if (!valid) {
      return NextResponse.json(
        { error: "Senha incorreta. A conta não foi excluída." },
        { status: 401 }
      );
    }

    // Cascade delete removes cycles, subjects, logs, notebooks, questions, revisions, securityLogs
    await prisma.user.delete({ where: { id: user.id } });

    const res = NextResponse.json({ deleted: true });
    res.cookies.set(SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return res;
  } catch (err) {
    console.error("Delete account error:", err);
    return NextResponse.json(
      { error: "Erro interno ao excluir conta." },
      { status: 500 }
    );
  }
}
