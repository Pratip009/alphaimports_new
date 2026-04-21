// src/app/api/upload/sign/route.ts
// Returns a signed Cloudinary upload signature for client-side direct uploads.
// This way the API secret never leaves the server.

import { NextRequest, NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/auth";
import { generateSignedUploadParams } from "@/lib/cloudinary";

export async function POST(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user || (user.role !== "ADMIN" && user.role !== "MANAGER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { folder = "products" } = await req.json().catch(() => ({}));

  const params = generateSignedUploadParams(folder);
  return NextResponse.json(params);
}
