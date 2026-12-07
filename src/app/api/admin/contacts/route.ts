export const instant = false;

import { NextRequest, NextResponse } from "next/server";

import { requireAdmin } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { ContactSubmissionModel } from "@/server/db/models/contact";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireAdmin();
    await connectMongo();

    const q = (request.nextUrl.searchParams.get("q") || "").trim();
    const status = (request.nextUrl.searchParams.get("status") || "").trim();
    const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get("limit") || 20)));

    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
        { subject: { $regex: q, $options: "i" } },
        { message: { $regex: q, $options: "i" } },
      ];
    }

    const [total, items, newCount, readCount, repliedCount, archivedCount] =
      await Promise.all([
        ContactSubmissionModel.countDocuments(filter),
        ContactSubmissionModel.find(filter)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .populate("handledBy", "email name username")
          .lean(),
        ContactSubmissionModel.countDocuments({ status: "new" }),
        ContactSubmissionModel.countDocuments({ status: "read" }),
        ContactSubmissionModel.countDocuments({ status: "replied" }),
        ContactSubmissionModel.countDocuments({ status: "archived" }),
      ]);

    return NextResponse.json({
      ok: true,
      requestId,
      total,
      page,
      limit,
      items,
      stats: {
        new: newCount,
        read: readCount,
        replied: repliedCount,
        archived: archivedCount,
        total: newCount + readCount + repliedCount + archivedCount,
      },
    });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
