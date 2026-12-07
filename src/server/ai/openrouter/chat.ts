import "server-only";

import type { ChatMessage, ChatResult } from "@/server/ai/provider";
import { openRouterFetch } from "@/server/ai/openrouter/client";
import { AppError } from "@/server/errors/app-error";

export async function openRouterChat(input: {
  model: string;
  messages: ChatMessage[];
}): Promise<ChatResult> {
  const response = await openRouterFetch("/chat/completions", {
    method: "POST",
    body: JSON.stringify({
      model: input.model,
      messages: input.messages,
    }),
  });

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    model?: string;
    usage?: Record<string, unknown>;
  };

  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new AppError({
      category: "dependency",
      code: "openrouter_empty_chat",
      publicMessage: "The AI service is temporarily unavailable. Please try again later.",
    });
  }

  return {
    text,
    model: data.model ?? input.model,
    usage: data.usage,
  };
}
