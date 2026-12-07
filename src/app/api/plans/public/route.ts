export const instant = false;

import { NextResponse } from "next/server";

import { connectMongo } from "@/server/db/mongoose";
import { PlanModel } from "@/server/db/models/plan";
import { toErrorResponse } from "@/server/errors/to-response";
import { createRequestId } from "@/server/logging";

/** Public pricing — active plans only, no secrets. */
export async function GET() {
  const requestId = createRequestId();
  try {
    await connectMongo();
    const plans = await PlanModel.find({ status: "active" })
      .sort({ displayOrder: 1, monthlyPrice: 1 })
      .select(
        "name slug description monthlyPrice yearlyPrice currency billingPeriod includedCredits bonusCredits features featured badge commercialUse priorityProcessing videoDurationLimitSec maxImageResolution maxConcurrentGenerations generationHistoryDays savedPresets approxVideosLabel",
      )
      .lean();
    return NextResponse.json({ ok: true, requestId, plans });
  } catch (error) {
    return toErrorResponse(error, requestId);
  }
}
