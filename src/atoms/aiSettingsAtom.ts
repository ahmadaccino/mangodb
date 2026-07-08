import { localJsonStorage } from "@/lib/utils";
import { atomWithStorage } from "jotai/utils";

export type AiProvider = "openai" | "bedrock";

export type AiSettings = {
  provider: AiProvider;
  openaiApiKey: string;
  openaiModel: string;
  bedrockApiKey: string;
  bedrockRegion: string;
  bedrockModel: string;
};

const defaultSettings: AiSettings = {
  provider: "bedrock",
  openaiApiKey: "",
  openaiModel: "gpt-4o-mini",
  bedrockApiKey: "",
  bedrockRegion: "us-east-1",
  bedrockModel: "us.anthropic.claude-sonnet-4-6",
};

export const aiSettingsAtom = atomWithStorage<AiSettings>(
  "ai-settings-v2",
  defaultSettings,
  localJsonStorage
);

// Legacy compat — these are no longer used directly but keep for migration
export const aiApiKeyAtom = aiSettingsAtom;
export const aiModelAtom = aiSettingsAtom;
