import "server-only";

/** OpenRouter models SHALMAD uses automatically — no admin toggle required. */
export const PLATFORM_IMAGE_SLUGS = [
  "openai/gpt-image-2",
  "google/gemini-3-pro-image",
] as const;

export const PLATFORM_VIDEO_SLUG_PREFIXES = [
  "bytedance/seedance-2.0-mini",
  "bytedance/seedance-2.0-fast",
  "bytedance/seedance-2.5-flash",
  "google/gemini-omni-1.2-flash",
  "google/veo-3.1-fast",
  "google/veo-3.1-lite",
  "bytedance/seedance-2.5",
  "bytedance/seedance-2.0",
  "kwaivgi/kling-v4.0",
  "minimax/hailuo-3",
] as const;

export const PLATFORM_CHAT_SLUGS = [
  "anthropic/claude-sonnet-4",
  "anthropic/claude-3.5-sonnet",
  "openai/gpt-4.1",
  "openai/gpt-4o",
  "google/gemini-2.5-flash",
  "google/gemini-2.0-flash",
] as const;

function matchesFamily(slug: string, family: string) {
  const s = slug.toLowerCase();
  const f = family.toLowerCase();
  return s === f || s.startsWith(`${f}-`) || s.startsWith(`${f}/`);
}

export function isAutoEnabledPlatformModel(slug: string) {
  const s = slug.toLowerCase();

  if (
    s.includes("gpt-image-2") ||
    s.includes("gemini-3-pro-image") ||
    s.includes("gemini-2.5-flash-image") ||
    s.includes("nano-banana")
  ) {
    return true;
  }

  if (PLATFORM_IMAGE_SLUGS.some((id) => matchesFamily(s, id))) {
    return true;
  }

  if (PLATFORM_VIDEO_SLUG_PREFIXES.some((id) => matchesFamily(s, id))) {
    return true;
  }

  // Chat families must not match image variants like gemini-2.5-flash-image.
  if (s.includes("-image") || s.includes("/image")) {
    return false;
  }

  if (PLATFORM_CHAT_SLUGS.some((id) => matchesFamily(s, id))) {
    return true;
  }

  return false;
}
