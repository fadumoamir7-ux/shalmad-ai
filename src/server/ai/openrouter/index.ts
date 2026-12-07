import "server-only";

import type { AIProvider } from "@/server/ai/provider";
import { openRouterChat } from "@/server/ai/openrouter/chat";
import { openRouterGenerateImage } from "@/server/ai/openrouter/images";
import {
  listOpenRouterChatModels,
  listOpenRouterImageModels,
  listOpenRouterVideoModels,
} from "@/server/ai/openrouter/models";
import { openRouterGetVideoJob, openRouterSubmitVideo } from "@/server/ai/openrouter/videos";

export const openRouterProvider: AIProvider = {
  id: "openrouter",
  async listModels() {
    const [chat, image, video] = await Promise.all([
      listOpenRouterChatModels(),
      listOpenRouterImageModels(),
      listOpenRouterVideoModels(),
    ]);
    return [...chat, ...image, ...video];
  },
  chat: openRouterChat,
  generateImage: openRouterGenerateImage,
  submitVideo: openRouterSubmitVideo,
  getVideoJob: openRouterGetVideoJob,
};
