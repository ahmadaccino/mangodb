import type { ConnectionType } from "@/atoms/mongoConnectionsAtom";
import type { AiProvider } from "@/atoms/aiSettingsAtom";

export interface GenerateQueryOptions {
  prompt: string;
  schema: string | null;
  connectionType: ConnectionType;
  provider: AiProvider;
  apiKey: string;
  model: string;
  region?: string;
}

export async function generateQuery(
  opts: GenerateQueryOptions
): Promise<string> {
  const { generateText } = await import("ai");
  const systemPrompt = buildSystemPrompt(opts.connectionType, opts.schema);

  let result: { text: string };

  if (opts.provider === "bedrock") {
    const { createOpenAI } = await import("@ai-sdk/openai");
    // Bedrock Anthropic endpoint is OpenAI-compatible via the mantle proxy
    const bedrock = createOpenAI({
      baseURL: `https://bedrock-runtime.${opts.region || "us-east-1"}.amazonaws.com/model/${opts.model}/invoke`,
      apiKey: opts.apiKey,
      // Use the Anthropic-on-Bedrock mantle endpoint which is messages-API compatible
      ...(opts.apiKey && {
        baseURL: `https://bedrock-mantle.${opts.region || "us-east-1"}.api.aws/anthropic/v1`,
      }),
    });
    result = await generateText({
      model: bedrock(opts.model),
      system: systemPrompt,
      prompt: opts.prompt,
    });
  } else {
    const { createOpenAI } = await import("@ai-sdk/openai");
    const openai = createOpenAI({ apiKey: opts.apiKey });
    result = await generateText({
      model: openai(opts.model || "gpt-4o-mini"),
      system: systemPrompt,
      prompt: opts.prompt,
    });
  }

  // Strip markdown code fences if present
  return result.text
    .replace(/^```(?:javascript|js|sql|partiql)?\n?/i, "")
    .replace(/\n?```$/i, "")
    .trim();
}

function buildSystemPrompt(
  connectionType: ConnectionType,
  schema: string | null
): string {
  const base =
    connectionType === "dynamodb"
      ? `You are a DynamoDB PartiQL query generator. Output ONLY the PartiQL statement, no explanation, no markdown.
Example output: SELECT * FROM "Users" WHERE "age" > 25
Use double quotes for table and attribute names. Support SELECT, INSERT, UPDATE, DELETE statements.`
      : `You are a MongoDB query generator. Output ONLY the JavaScript query expression, no explanation, no markdown.
Example output: db.getCollection("users").find({ age: { $gt: 25 } })
Use db.getCollection("name") syntax. Support find, aggregate, updateOne, deleteOne, etc.
Available helpers: ObjectId("..."), ISODate("..."), NumberLong(...), NumberInt(...), UUID("...")`;

  if (schema) {
    return `${base}\n\nCollection schema (field names, types, and examples):\n${schema}`;
  }

  return base;
}
