import { boundedProcess, ProcessFailure } from "./process";
import { extractPayload } from "./gateway";
import {
  conversationStreamLimit,
  previewText,
  streamCodex,
  type ObserveConversation,
} from "./conversation-stream";
export type ConversationProvider = "codex" | "claude" | "antigravity";
export function configuredArgs(
  provider: ConversationProvider,
  profile: string,
  model = "",
  stream = false,
) {
  if (provider === "antigravity")
    return [
      "--input-format",
      "stream-json",
      "--output-format",
      "stream-json",
      "--sandbox",
      "--disable-slash-commands",
      "--settings",
      JSON.stringify({
        agentMode: "",
        toolPermission: "strict",
        allowNonWorkspaceAccess: false,
        permissions: {
          deny: [
            "read_file(*)",
            "write_file(*)",
            "read_url(*)",
            "execute_url(*)",
            "command(*)",
            "mcp(*)",
          ],
        },
      }),
      ...(profile ? ["--agent", profile] : []),
      ...(model ? ["--model", model] : []),
    ];
  if (provider === "codex")
    return [
      "exec",
      "--ephemeral",
      "--skip-git-repo-check",
      "--disable",
      "shell_tool",
      "--disable",
      "unified_exec",
      "--color",
      "never",
      "--json",
      ...(profile ? ["--profile", profile] : []),
      ...(model ? ["--model", model] : []),
      "-",
    ];
  // Keep native user settings, provider/auth and permission policy. App actions use the validated bridge.
  return [
    "-p",
    "--output-format",
    stream ? "stream-json" : "json",
    ...(stream ? ["--verbose", "--include-partial-messages"] : []),
    "--tools",
    "",
    "--no-session-persistence",
    ...(profile ? ["--agent", profile] : []),
    ...(model ? ["--model", model] : []),
  ];
}
export async function configuredTask(
  provider: ConversationProvider,
  profile: string,
  prompt: string,
  cwd: string,
  signal: AbortSignal,
  model = "",
  observe?: ObserveConversation,
) {
  if (provider === "codex" && observe)
    return streamCodex(profile, prompt, cwd, signal, model, observe);
  const preview = observe && previewText(observe);
  const streamClaude = provider === "claude" && !!observe;
  const output = await boundedProcess(
    provider === "antigravity" ? "agy" : provider,
    configuredArgs(provider, profile, model, streamClaude),
    {
      cwd,
      input:
        provider === "antigravity"
          ? JSON.stringify({ event: "user", message: { content: prompt } }) +
            "\n"
          : prompt,
      signal,
      timeout: 120000,
      limit: streamClaude ? conversationStreamLimit : 256000,
      onLine: preview
        ? (line) => {
            if (!line.trim()) return;
            const event = JSON.parse(line) as {
              type?: string;
              event?:
                | string
                | {
                    type?: string;
                    index?: number;
                    delta?: { type?: string; text?: string };
                  };
              step_update?: {
                step_type?: string;
                text_delta?: string;
                step_index?: number;
              };
            };
            const step = event.step_update;
            if (
              provider === "antigravity" &&
              event.event === "step_update" &&
              step?.step_type === "agent_response" &&
              typeof step.step_index === "number" &&
              typeof step.text_delta === "string"
            )
              preview(step.step_index, step.text_delta);
            const part = event.event;
            if (
              streamClaude &&
              event.type === "stream_event" &&
              typeof part === "object" &&
              part?.type === "content_block_delta" &&
              part.delta?.type === "text_delta" &&
              typeof part.index === "number" &&
              typeof part.delta.text === "string"
            )
              preview(part.index, part.delta.text);
          }
        : undefined,
    },
  );
  if (!streamClaude) return extractPayload(provider, output);
  const terminal = output.trim().split("\n").at(-1) || "";
  if (Buffer.byteLength(terminal) > 256000)
    throw new ProcessFailure("output_limit");
  if (JSON.parse(terminal)?.type !== "result")
    throw new Error("Claude Code did not complete the requested turn.");
  return extractPayload(provider, terminal);
}
export async function configuredSearch(
  prompt: string,
  cwd: string,
  signal: AbortSignal,
) {
  return extractPayload(
    "codex",
    await boundedProcess(
      "codex",
      ["--search", ...configuredArgs("codex", "")],
      { cwd, input: prompt, signal, timeout: 120000, limit: 256000 },
    ),
  );
}
