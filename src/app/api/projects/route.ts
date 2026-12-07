export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireUser } from "@/server/auth/session";
import { connectMongo } from "@/server/db/mongoose";
import { ProjectModel } from "@/server/db/models/project";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";

const createSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000).optional(),
});

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    await connectMongo();
    const projects = await ProjectModel.find({
      ownerId: user.id,
      deletedAt: null,
    })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      {
        ok: true,
        requestId,
        projects: projects.map((project) => ({
          id: String(project._id),
          title: project.title,
          description: project.description,
          status: project.status,
          createdAt: project.createdAt,
        })),
      },
      { headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    const body = createSchema.parse(await request.json());
    await connectMongo();

    const project = await ProjectModel.create({
      ownerId: user.id,
      title: body.title,
      description: body.description ?? "",
    });

    return NextResponse.json(
      {
        ok: true,
        requestId,
        project: {
          id: String(project._id),
          title: project.title,
          description: project.description,
          status: project.status,
        },
      },
      { status: 201, headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
