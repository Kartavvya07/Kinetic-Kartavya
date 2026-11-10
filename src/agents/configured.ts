import { boundedProcess } from "./process";
import { extractPayload } from "./gateway";
export type ConversationProvider = "codex" | "claude" | "antigravity";
export function configuredArgs(
  provider: ConversationProvider,
  profile: string,
  model = "",
) {
  if (provider === "antigravity")
    return [
      "--input-format",
      "stream-json",
      "--output-format",
      "stream-json",
      "--mode",
      "plan",
      "--sandbox",
      "--disable-slash-commands",
      "--print-timeout",
      "110s",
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
    "json",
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
) {
  return extractPayload(
    provider,
    await boundedProcess(
      provider === "antigravity" ? "agy" : provider,
      configuredArgs(provider, profile, model),
      {
        cwd,
        input:
          provider === "antigravity"
            ? JSON.stringify({ event: "user", message: { content: prompt } }) +
              "\n"
            : prompt,
        signal,
        timeout: 120000,
        limit: 256000,
      },
    ),
  );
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
