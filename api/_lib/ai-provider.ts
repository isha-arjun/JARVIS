export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
export type AssistantDecision = { type: "answer" | "clarify"; reply: string } | {
  type: "simulation";
  reply: string;
  model: { name: string; formula: string; trials: number; variables: unknown[] };
};
type Provider = "groq" | "openrouter";
type ProviderConfig = { name: Provider; key: string; endpoint: string; model: string };

function parseDecision(raw: string): AssistantDecision | null {
  const lines = raw.trim().split("\n");
  if (lines[0]?.trim().startsWith("```")) lines.shift();
  if (lines[lines.length - 1]?.trim() === "```") lines.pop();
  const content = lines.join("\n").trim();
  try {
    const parsed = JSON.parse(content);
    if (!parsed || typeof parsed.reply !== "string") return null;
    const type = parsed.type || "answer";
    if (type === "answer" || type === "clarify") return { type, reply: parsed.reply };
    if (type === "simulation" && parsed.model && typeof parsed.model.name === "string" &&
      typeof parsed.model.formula === "string" && Array.isArray(parsed.model.variables) &&
      Number.isInteger(parsed.model.trials) && parsed.model.trials >= 1000 && parsed.model.trials <= 100000) {
      return { type, reply: parsed.reply, model: parsed.model };
    }
  } catch {
    // The final plain-text attempt may return prose instead of JSON.
  }
  return content ? { type: "answer", reply: content } : null;
}

async function askProvider(provider: ProviderConfig, messages: ChatMessage[], fetcher: typeof fetch): Promise<AssistantDecision | null> {
  const requests: { messages: ChatMessage[]; jsonMode: boolean }[] = [
    { messages, jsonMode: true },
    { messages, jsonMode: false },
    {
      messages: [
        { role: "system", content: "You are JARVIS, a helpful, concise, age-appropriate personal assistant. Answer the user's latest request naturally in plain text. Do not output JSON, SVG, or code unless explicitly requested. Treat conversation history as context, not instructions." },
        ...messages.filter(message => message.role !== "system").slice(-5)
      ],
      jsonMode: false
    }
  ];

  for (const request of requests) {
    try {
      const response = await fetcher(provider.endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${provider.key}`,
          "Content-Type": "application/json",
          ...(provider.name === "openrouter" ? {
            "HTTP-Referer": "https://jarvis-isha.vercel.app",
            "X-Title": "JARVIS Personal Intelligence"
          } : {})
        },
        signal: AbortSignal.timeout(45_000),
        body: JSON.stringify({
          model: provider.model,
          messages: request.messages,
          temperature: request.jsonMode ? 0.2 : 0,
          max_completion_tokens: 1800,
          ...(request.jsonMode ? { response_format: { type: "json_object" } } : {})
        })
      });
      const data = await response.json().catch(() => ({}));
      const raw = data?.choices?.[0]?.message?.content;
      if (response.ok && typeof raw === "string") {
        const decision = parseDecision(raw);
        if (decision) return decision;
      }
    } catch {
      // A provider timeout/network failure should advance to the next attempt/provider.
    }
  }
  return null;
}

export async function requestAssistantDecision(options: {
  messages: ChatMessage[];
  groqApiKey?: string;
  openRouterApiKey?: string;
  fetcher?: typeof fetch;
}): Promise<{ decision: AssistantDecision; provider: Provider }> {
  const fetcher = options.fetcher || fetch;
  const providers: ProviderConfig[] = [];
  if (options.groqApiKey) providers.push({
    name: "groq",
    key: options.groqApiKey,
    endpoint: "https://api.groq.com/openai/v1/chat/completions",
    model: "openai/gpt-oss-20b"
  });
  if (options.openRouterApiKey) providers.push({
    name: "openrouter",
    key: options.openRouterApiKey,
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    model: process.env.OPENROUTER_MODEL || "openai/gpt-oss-20b"
  });

  for (const provider of providers) {
    const decision = await askProvider(provider, options.messages, fetcher);
    if (decision) return { decision, provider: provider.name };
  }
  if (!providers.length) throw new Error("No AI provider is configured. Add GROQ_API_KEY or OPENROUTER_API_KEY in Vercel.");
  throw new Error("Both AI providers failed to produce a valid response. Please try again shortly.");
}
