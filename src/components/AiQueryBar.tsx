import { aiSettingsAtom, type AiProvider } from "@/atoms/aiSettingsAtom";
import type { ConnectionType } from "@/atoms/mongoConnectionsAtom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { generateQuery } from "@/lib/ai";
import { cn } from "@/lib/utils";
import type { SchemaFieldInfo, SchemaSnapshot } from "@/types/electron.d";
import { useAtom } from "jotai/react";
import { Loader2, Settings, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface AiQueryBarProps {
  connectionType: ConnectionType;
  schema: SchemaSnapshot | null;
  onQueryGenerated: (query: string) => void;
  visible: boolean;
  onClose: () => void;
}

function schemaToContext(schema: SchemaSnapshot): string {
  const lines: string[] = [];
  lines.push(
    `Collection: ${schema.collectionName} (${schema.totalSampled} docs sampled)`
  );
  for (const [key, field] of Object.entries(schema.fields)) {
    lines.push(formatField(key, field, 0));
  }
  return lines.join("\n");
}

function formatField(
  key: string,
  field: SchemaFieldInfo,
  depth: number
): string {
  const indent = "  ".repeat(depth);
  let line = `${indent}${key}: ${field.types.join(" | ")}`;
  if (field.examples.length > 0) {
    line += ` (e.g. ${field.examples.slice(0, 2).join(", ")})`;
  }
  if (field.children) {
    for (const [childKey, childField] of Object.entries(field.children)) {
      line += "\n" + formatField(childKey, childField, depth + 1);
    }
  }
  return line;
}

export function AiQueryBar({
  connectionType,
  schema,
  onQueryGenerated,
  visible,
  onClose,
}: AiQueryBarProps) {
  const [settings, setSettings] = useAtom(aiSettingsAtom);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const envChecked = useRef(false);

  // Auto-populate from env vars on first render
  useEffect(() => {
    if (envChecked.current) return;
    envChecked.current = true;
    (async () => {
      try {
        const env = await window.ipcRenderer.getEnvVars([
          "AWS_BEARER_TOKEN_BEDROCK",
          "AWS_REGION",
          "AWS_DEFAULT_REGION",
        ]);
        const bedrockKey = env.AWS_BEARER_TOKEN_BEDROCK;
        const region = env.AWS_REGION || env.AWS_DEFAULT_REGION;

        if (bedrockKey && !settings.bedrockApiKey) {
          setSettings((prev) => ({
            ...prev,
            provider: "bedrock" as AiProvider,
            bedrockApiKey: bedrockKey,
            ...(region && { bedrockRegion: region }),
          }));
        }
      } catch {
        // Env vars not available, ignore
      }
    })();
  }, [settings.bedrockApiKey, setSettings]);

  if (!visible) return null;

  const activeKey =
    settings.provider === "bedrock"
      ? settings.bedrockApiKey
      : settings.openaiApiKey;
  const hasKey = !!activeKey.trim();

  async function handleSubmit() {
    if (!prompt.trim() || !hasKey) return;
    setLoading(true);
    setError(null);
    try {
      const schemaContext = schema ? schemaToContext(schema) : null;
      const result = await generateQuery({
        prompt: prompt.trim(),
        schema: schemaContext,
        connectionType,
        provider: settings.provider,
        apiKey: activeKey,
        model:
          settings.provider === "bedrock"
            ? settings.bedrockModel
            : settings.openaiModel,
        region: settings.bedrockRegion,
      });
      onQueryGenerated(result);
      setPrompt("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate query");
    } finally {
      setLoading(false);
    }
  }

  // Settings view
  if (!hasKey || showSettings) {
    return (
      <div className="flex flex-col gap-2 border-b bg-muted/30 px-3 py-2">
        <div className="flex items-center gap-2">
          <Sparkles className="size-3.5 text-purple-500 shrink-0" />
          <span className="text-xs font-medium">AI Query — Settings</span>
          {/* Provider toggle */}
          <div className="flex items-center gap-1 rounded-md border p-0.5 ml-2">
            {(["bedrock", "openai"] as AiProvider[]).map((p) => (
              <button
                key={p}
                onClick={() =>
                  setSettings((prev) => ({ ...prev, provider: p }))
                }
                className={cn(
                  "rounded px-2 py-0.5 text-[11px] font-medium transition-colors",
                  settings.provider === p
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {p === "bedrock" ? "Bedrock" : "OpenAI"}
              </button>
            ))}
          </div>
          <div className="ml-auto">
            {hasKey && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs"
                onClick={() => setShowSettings(false)}
              >
                Done
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={onClose}
            >
              <X className="size-3.5" />
            </Button>
          </div>
        </div>

        {settings.provider === "bedrock" ? (
          <div className="flex items-center gap-2">
            <Label className="text-[11px] text-muted-foreground w-14 shrink-0">
              Token
            </Label>
            <Input
              type="password"
              value={settings.bedrockApiKey}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  bedrockApiKey: e.target.value,
                }))
              }
              placeholder="AWS bearer token (auto-detected from env)"
              className="h-7 text-xs flex-1"
            />
            <Label className="text-[11px] text-muted-foreground w-12 shrink-0 text-right">
              Region
            </Label>
            <Input
              value={settings.bedrockRegion}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  bedrockRegion: e.target.value,
                }))
              }
              placeholder="us-east-1"
              className="h-7 text-xs w-24"
            />
            <Label className="text-[11px] text-muted-foreground w-12 shrink-0 text-right">
              Model
            </Label>
            <Input
              value={settings.bedrockModel}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  bedrockModel: e.target.value,
                }))
              }
              placeholder="us.anthropic.claude-sonnet-4-6"
              className="h-7 text-xs w-56"
            />
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Label className="text-[11px] text-muted-foreground w-14 shrink-0">
              API Key
            </Label>
            <Input
              type="password"
              value={settings.openaiApiKey}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  openaiApiKey: e.target.value,
                }))
              }
              placeholder="sk-..."
              className="h-7 text-xs flex-1"
            />
            <Label className="text-[11px] text-muted-foreground w-12 shrink-0 text-right">
              Model
            </Label>
            <Input
              value={settings.openaiModel}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  openaiModel: e.target.value,
                }))
              }
              placeholder="gpt-4o-mini"
              className="h-7 text-xs w-32"
            />
          </div>
        )}

        {settings.provider === "bedrock" && settings.bedrockApiKey && (
          <p className="text-[10px] text-green-600 dark:text-green-500">
            ✓ Bedrock token detected from environment
          </p>
        )}
      </div>
    );
  }

  // Query input view
  return (
    <div className="flex items-center gap-2 border-b bg-muted/30 px-3 py-1.5">
      <Sparkles className="size-3.5 text-purple-500 shrink-0" />
      <span className="text-[10px] text-muted-foreground uppercase tracking-wider shrink-0">
        {settings.provider === "bedrock" ? "Claude" : settings.openaiModel}
      </span>
      <Input
        ref={inputRef}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder={
          connectionType === "dynamodb"
            ? "Describe your DynamoDB query in English..."
            : "Describe what you want to query..."
        }
        className="h-7 text-xs flex-1 border-none shadow-none focus-visible:ring-0"
        autoFocus
        disabled={loading}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
          }
          if (e.key === "Escape") {
            onClose();
          }
        }}
      />
      {error && (
        <span className="text-[10px] text-destructive max-w-[200px] truncate">
          {error}
        </span>
      )}
      <Button
        variant="ghost"
        size="sm"
        className="h-6 w-6 p-0"
        onClick={() => setShowSettings(true)}
        title="AI settings"
      >
        <Settings className="size-3" />
      </Button>
      <Button
        size="sm"
        className="h-7 gap-1 px-2 text-xs"
        onClick={handleSubmit}
        disabled={loading || !prompt.trim()}
      >
        {loading ? (
          <Loader2 className="size-3 animate-spin" />
        ) : (
          <Sparkles className="size-3" />
        )}
        Generate
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="h-6 w-6 p-0"
        onClick={onClose}
      >
        <X className="size-3.5" />
      </Button>
    </div>
  );
}
