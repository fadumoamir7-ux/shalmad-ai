export const CREATE_DRAFT_KEY = "shalmadCreateDraft";

export type CreateDraft = {
  mode?: "ugc" | "prompt" | "image";
  idea?: string;
  seedance?: boolean;
  product?: {
    name: string;
    previewUrl: string;
  } | null;
  image?: {
    name: string;
    previewUrl: string;
  } | null;
};

export function saveCreateDraft(draft: CreateDraft) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(CREATE_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    /* quota / private mode */
  }
}

export function readCreateDraft(): CreateDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(CREATE_DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CreateDraft;
  } catch {
    return null;
  }
}

export function clearCreateDraft() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(CREATE_DRAFT_KEY);
}
