/** Credit costs aligned with HufanUGC public image pricing (OpenRouter-backed models only). */
export function estimateImageCredits(modelSlug: string | null | undefined): number {
  const slug = (modelSlug || "").toLowerCase();
  if (slug.includes("gemini-3-pro-image") || slug.includes("nano-banana")) return 25;
  if (slug.includes("gpt-image")) return 21;
  return 21;
}

export function friendlyImageModelName(slug: string, fallback?: string): string {
  const s = slug.toLowerCase();
  if (s.includes("gemini-3-pro-image") || s.includes("nano-banana-pro")) return "Nano Banana";
  if (s.includes("nano-banana") || s.includes("gemini-2.5-flash-image") || s.includes("gemini-3.1-flash-image")) {
    return "Nano Banana";
  }
  if (s.includes("gpt-image")) return "GPT Image";
  const short = (fallback || slug).replace(/^Google:\s*/i, "").replace(/^OpenAI:\s*/i, "");
  return short;
}

export function friendlyImageModelHint(slug: string): string {
  const s = slug.toLowerCase();
  if (s.includes("gemini-3-pro-image") || s.includes("nano-banana")) {
    return "Keeps people and products consistent · edits reference images";
  }
  if (s.includes("gpt-image")) {
    return "Sharp packaging detail · readable labels";
  }
  return "Image model";
}
