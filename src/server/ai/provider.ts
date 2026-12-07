import "server-only";

export type AIModality = "chat" | "image" | "video";

export type ModelCapability = {
  slug: string;
  displayName: string;
  provider: string;
  modality: AIModality;
  enabled: boolean;
  available: boolean;
  inputTypes: Array<"text" | "image" | "video">;
  outputTypes: Array<"text" | "image" | "video">;
  aspectRatios: string[];
  durationsSeconds: number[];
  resolutions: string[];
  audioSupported: boolean;
  supportsMotionControl: boolean;
  pricingNote?: string;
  unavailableReason?: string;
};

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type ChatResult = {
  text: string;
  model: string;
  usage?: Record<string, unknown>;
};

export type ImageGenerationInput = {
  model: string;
  prompt: string;
  aspectRatio?: string;
  resolution?: string;
  quality?: "auto" | "low" | "medium" | "high";
  outputFormat?: "png" | "jpeg" | "webp";
  referenceImageUrls?: string[];
};

export type ImageGenerationResult = {
  images: Array<{ url?: string; b64?: string; mediaType?: string }>;
  model: string;
};

export type VideoGenerationInput = {
  model: string;
  prompt: string;
  aspectRatio?: string;
  duration?: number;
  resolution?: string;
  frameImages?: Array<{ url: string; frameType: "first_frame" | "last_frame" }>;
  inputReferences?: Array<{ url: string; type: "image" | "video" | "audio" }>;
};

export type VideoJob = {
  id: string;
  status: "queued" | "running" | "completed" | "failed" | "cancelled" | "expired";
  pollingUrl?: string;
  /** Authenticated content URLs — require Bearer token; not playable in <video>. */
  unsignedUrls?: string[];
  /** Signed browser-safe media URLs when OpenRouter provides them. */
  signedUrls?: string[];
  errorMessage?: string;
};

export interface AIProvider {
  id: string;
  listModels(): Promise<ModelCapability[]>;
  chat(input: { model: string; messages: ChatMessage[] }): Promise<ChatResult>;
  generateImage?(input: ImageGenerationInput): Promise<ImageGenerationResult>;
  submitVideo?(input: VideoGenerationInput): Promise<VideoJob>;
  getVideoJob?(jobIdOrPollingUrl: string): Promise<VideoJob>;
}
