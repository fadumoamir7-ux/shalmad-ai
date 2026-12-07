export const instant = false;

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireUser } from "@/server/auth/session";
import { isOpenRouterConfigured } from "@/server/ai/openrouter/client";
import { openRouterChat } from "@/server/ai/openrouter/chat";
import { findEnabledModelForTool } from "@/server/ai/capabilities";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";

const bodySchema = z.object({
  idea: z.string().trim().min(3).max(4000),
  mode: z.enum(["video", "image"]).optional().default("video"),
  hasReferenceImage: z.boolean().optional(),
});

const VIDEO_SYSTEM = `You are SHALMAD Director, a UGC video director.
Return concise JSON only with keys:
improvedPrompt (string),
storyboard (array of {startSec,endSec,action,camera}),
risks (string array),
aspectRatioSuggestion (string),
notes (string).
Prefer handheld phone realism, readable product labels, and natural skin.
Do not invent unavailable model capabilities.`;

const IMAGE_SYSTEM = `You are SHALMAD Director for product and ad stills.
Return concise JSON only with keys:
improvedPrompt (string),
storyboard (empty array),
risks (string array),
aspectRatioSuggestion (string — prefer 1:1, 4:5, 9:16, or 16:9),
notes (string).
Write a single production-ready image prompt: subject, action/pose, setting, lighting, camera, realism, and readable packaging when a product is involved.
If a reference photo is attached, instruct the model to preserve product identity, label text, and proportions.
No text overlays, watermarks, or logos that are not on the product.
Do not invent unavailable model capabilities.`;

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireUser();
    const body = bodySchema.parse(await request.json());

    if (!isOpenRouterConfigured()) {
      return NextResponse.json(
        {
          ok: true,
          unavailable: true,
          requestId,
          message: "Director needs OPENROUTER_API_KEY before it can plan shots.",
        },
        { headers: { "x-request-id": requestId } },
      );
    }

    const model = await findEnabledModelForTool("director");
    if (!model) {
      return NextResponse.json(
        {
          ok: true,
          unavailable: true,
          requestId,
          message:
            "No enabled chat model is available. An admin must sync and enable a chat model first.",
        },
        { headers: { "x-request-id": requestId } },
      );
    }

    const userMessage =
      body.mode === "image"
        ? [
            body.hasReferenceImage
              ? "A reference product/person photo is attached for image-to-image."
              : "Text-to-image only — no reference photo.",
            body.idea,
          ].join("\n")
        : body.idea;

    const result = await openRouterChat({
      model: model.slug,
      messages: [
        { role: "system", content: body.mode === "image" ? IMAGE_SYSTEM : VIDEO_SYSTEM },
        { role: "user", content: userMessage },
      ],
    });

    let plan: unknown = { raw: result.text };
    try {
      plan = JSON.parse(result.text);
    } catch {
      plan = {
        improvedPrompt: result.text,
        storyboard: [],
        risks: ["Director returned non-JSON text; review manually before spending credits."],
        aspectRatioSuggestion: body.mode === "image" ? "1:1" : "9:16",
        notes: result.text,
      };
    }

    return NextResponse.json(
      { ok: true, requestId, model: result.model, plan },
      { headers: { "x-request-id": requestId } },
    );
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
