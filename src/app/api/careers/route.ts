import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { seedCareerTemplates } from "@/lib/careers-data";
import { searchBancasForCareer } from "@/lib/banca-scraper";

export async function GET(req: NextRequest) {
  await seedCareerTemplates();

  const searchBancaSlug = req.nextUrl.searchParams.get("searchBanca");

  const careers = await prisma.careerTemplate.findMany({
    include: {
      subjects: {
        orderBy: { priority: "asc" },
      },
    },
    orderBy: { name: "asc" },
  });

  if (searchBancaSlug) {
    const career = careers.find((c) => c.slug === searchBancaSlug);
    if (!career) {
      return NextResponse.json(
        { error: "Carreira não encontrada." },
        { status: 404 }
      );
    }
    const bancaSearch = await searchBancasForCareer(career.slug, career.name);
    await prisma.careerTemplate.update({
      where: { id: career.id },
      data: { lastSyncedAt: new Date() },
    });
    return NextResponse.json({
      career,
      bancaSearch,
    });
  }

  return NextResponse.json({ careers });
}
