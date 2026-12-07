/** Credit costs for OpenRouter video jobs (duration-weighted). */
export function estimateVideoCredits(
  durationSeconds: number | null | undefined,
  _modelSlug?: string | null,
): number {
  const secs = Math.max(1, Math.round(durationSeconds || 5));
  return Math.max(10, Math.round(secs * 4));
}

export function friendlyVideoModelName(slug: string, fallback?: string): string {
  const s = slug.toLowerCase();
  if (s.includes("seedance-2.0-mini")) return "Seedance Mini";
  if (s.includes("seedance-2.5-flash")) return "Seedance Flash";
  if (s.includes("seedance-2.0-fast")) return "Seedance Fast";
  if (s.includes("seedance")) return "Seedance";
  if (s.includes("kling")) return "Kling";
  if (s.includes("veo-3.1-fast")) return "Veo Fast";
  if (s.includes("veo-3.1-lite")) return "Veo Lite";
  if (s.includes("gemini-omni") || s.includes("veo")) return "Veo / Omni";
  if (s.includes("runway")) return "Runway";
  if (s.includes("minimax") || s.includes("hailuo")) return "Hailuo";
  if (s.includes("luma")) return "Luma";
  const short = (fallback || slug)
    .replace(/^Google:\s*/i, "")
    .replace(/^ByteDance:\s*/i, "")
    .replace(/^Kwaivgi:\s*/i, "")
    .replace(/^OpenAI:\s*/i, "");
  return short;
}

export function friendlyVideoModelHint(slug: string): string {
  const s = slug.toLowerCase();
  if (s.includes("flash") || s.includes("fast") || s.includes("mini") || s.includes("lite")) {
    return "Lower cost · good for quick product clips";
  }
  if (s.includes("seedance")) return "Strong product motion · image-to-video";
  if (s.includes("kling")) return "Cinematic motion · longer clips";
  if (s.includes("gemini-omni") || s.includes("veo")) return "High fidelity · natural camera";
  if (s.includes("runway")) return "Creative motion control";
  if (s.includes("minimax") || s.includes("hailuo")) return "Smooth character motion";
  return "Text-to-video and image-to-video";
}
