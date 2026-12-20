import { describe, expect, it, vi } from "vitest";
import { requestAssistantDecision } from "./ai-provider";

const messages = [{ role: "system", content: "system" }, { role: "user", content: "hello" }];
const ok = (reply: string) => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ type: "answer", reply }) } }] }), { status: 200 });
const failed = (status: number) => new Response(JSON.stringify({ error: { message: "provider unavailable" } }), { status });

describe("requestAssistantDecision", () => {
  it("uses Groq first and does not call OpenRouter when Groq succeeds", async () => {
    const fetcher = vi.fn().mockResolvedValue(ok("Groq response"));
    const result = await requestAssistantDecision({ messages, groqApiKey: "groq-test", openRouterApiKey: "router-test", fetcher });
    expect(result.provider).toBe("groq");
    expect(result.decision.reply).toBe("Groq response");
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][0]).toBe("https://api.groq.com/openai/v1/chat/completions");
  });

  it("falls back to OpenRouter when Groq is unavailable", async () => {
    const fetcher = vi.fn()
      .mockResolvedValueOnce(failed(429)).mockResolvedValueOnce(failed(429)).mockResolvedValueOnce(failed(429))
      .mockResolvedValueOnce(ok("OpenRouter response"));
    const result = await requestAssistantDecision({ messages, groqApiKey: "groq-test", openRouterApiKey: "router-test", fetcher });
    expect(result.provider).toBe("openrouter");
    expect(result.decision.reply).toBe("OpenRouter response");
    expect(fetcher.mock.calls[3][0]).toBe("https://openrouter.ai/api/v1/chat/completions");
  });

  it("uses OpenRouter when no Groq key is configured", async () => {
    const fetcher = vi.fn().mockResolvedValue(ok("Router response"));
    const result = await requestAssistantDecision({ messages, groqApiKey: undefined, openRouterApiKey: "router-test", fetcher });
    expect(result.provider).toBe("openrouter");
    expect(result.decision.reply).toBe("Router response");
  });

  it("throws a useful error when both providers fail", async () => {
    const fetcher = vi.fn().mockResolvedValue(failed(503));
    await expect(requestAssistantDecision({ messages, groqApiKey: "groq-test", openRouterApiKey: "router-test", fetcher })).rejects.toThrow(/both AI providers/i);
  });
});
