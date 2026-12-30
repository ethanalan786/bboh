import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    let config = await prisma.squareIntegration.findFirst();

    if (!config) {
      // Create default config
      config = await prisma.squareIntegration.create({
        data: {
          accessToken: "",
          locationId: "",
          environment: "SANDBOX",
          isEnabled: false,
          syncInterval: 3600,
        },
      });
    }

    // Don't return the access token for security
    const { accessToken, ...safeConfig } = config;

    return NextResponse.json(safeConfig);
  } catch (error) {
    console.error("Error fetching bistro Square config:", error);
    return NextResponse.json({ error: "Failed to fetch config" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { accessToken, locationId, environment, isEnabled, syncInterval } = body;

    let config = await prisma.squareIntegration.findFirst();

    if (config) {
      config = await prisma.squareIntegration.update({
        where: { id: config.id },
        data: {
          accessToken: accessToken || config.accessToken,
          locationId,
          environment,
          isEnabled,
          syncInterval,
          lastSyncAt: new Date(),
        },
      });
    } else {
      config = await prisma.squareIntegration.create({
        data: {
          accessToken,
          locationId,
          environment,
          isEnabled,
          syncInterval,
        },
      });
    }

    const { accessToken: _, ...safeConfig } = config;

    return NextResponse.json(safeConfig);
  } catch (error) {
    console.error("Error saving bistro Square config:", error);
    return NextResponse.json({ error: "Failed to save config" }, { status: 500 });
  }
}
