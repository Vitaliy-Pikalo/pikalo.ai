import { ask } from "@/lib/assistant/ask";
import { atStage, createAskHandler } from "@/lib/assistant/api";
import { converse, embedQuery } from "@/lib/assistant/embed-client";
import { retrievePassages } from "@/lib/assistant/retrieval";
import { hitRateLimit } from "@/lib/assistant/rate-limit";
import { recordWithheld } from "@/lib/assistant/review-queue";
import { createMcpToolRunner } from "@/lib/assistant/tools";

// Up to 4 model calls plus embedding and retrieval.
export const maxDuration = 60;

const MODEL_ID = process.env.ASSISTANT_MODEL_ID ?? "us.amazon.nova-micro-v1:0";
const tools = createMcpToolRunner();

export const POST = createAskHandler({
  run: (question) =>
    ask(question, {
      embed: (text) => atStage("embedding", () => embedQuery(text)),
      retrieve: (embedding) => atStage("retrieval", () => retrievePassages(embedding)),
      converse: (req) => atStage("model", () => converse(req)),
      tools: {
        specs: () => atStage("tools", () => tools.specs()),
        call: (name, input) => atStage("tools", () => tools.call(name, input)),
      },
      modelId: MODEL_ID,
    }),
  record: (item) => recordWithheld(item),
  limit: (ip) => hitRateLimit(ip),
});
