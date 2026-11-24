import { boundedProcess, ProcessFailure } from "./process";

export type ConversationActivity = {
  stage: "preparing" | "thinking" | "replying" | "checking";
  text: string;
  summary: string;
};

export type ObserveConversation = (
  update: Partial<Pick<ConversationActivity, "text" | "summary">>,
) => void;

// Streaming events repeat IDs and metadata for each reply fragment.
export const conversationStreamLimit = 2 * 1024 * 1024;

export function responsePreview(text: string) {
  // The reply is the first JSON field. Stop at its last complete character.
  const match =
    /^\s*\{\s*"response"\s*:\s*"((?:[^"\\\x00-\x1f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*)/.exec(
      text,
    );
  if (!match) return "";
  return (JSON.parse(`"${match[1]}"`) as string)
    .trimStart()
    .slice(0, 16000)
    .replace(/[\uD800-\uDBFF]$/, "");
}

export function previewText(observe: ObserveConversation) {
  let item: string | number | undefined,
    text = "",
    previous = "";
  return (key: string | number, delta: string, complete = false) => {
    text = (complete || key !== item ? delta : text + delta).slice(0, 100000);
    item = key;
    const reply = responsePreview(text);
    if (reply !== previous && (reply || complete)) {
      previous = reply;
      observe({ text: reply });
    }
  };
}

type CodexEvent = {
  id?: number | string;
  method?: string;
  error?: unknown;
  result?: { thread?: { id: string }; turn?: { id: string } };
  params?: {
    threadId?: string;
    turnId?: string;
    turn?: { id: string; status: string };
    itemId?: string;
    item?: { id: string; type: string; text?: string; phase?: string };
    delta?: string;
    summaryIndex?: number;
  };
};

export async function streamCodex(
  profile: string,
  prompt: string,
  cwd: string,
  signal: AbortSignal,
  model: string,
  observe: ObserveConversation,
) {
  const initialize = {
    id: 1,
    method: "initialize",
    params: { clientInfo: { name: "kynetic", version: "0.1.0" } },
  };
  const preview = previewText(observe);
  let thread: string | undefined,
    turn: string | undefined,
    finalText = "";
  let completed = false,
    summary = "",
    summaryPart = "";
  const commentary = new Set<string>();
  await boundedProcess(
    "codex",
    [
      ...(profile ? ["--profile", profile] : []),
      "--disable",
      "shell_tool",
      "--disable",
      "unified_exec",
      "app-server",
      "--stdio",
    ],
    {
      cwd,
      signal,
      timeout: 120000,
      limit: conversationStreamLimit,
      input: JSON.stringify(initialize) + "\n",
      keepStdinOpen: true,
      onLine(line, stdin) {
        if (!line.trim() || completed) return;
        const event = JSON.parse(line) as CodexEvent;
        const send = (message: object) =>
          stdin.write(JSON.stringify(message) + "\n");
        if (event.method && event.id !== undefined) {
          send({
            id: event.id,
            error: { code: -32601, message: "Unsupported client request" },
          });
          return;
        }
        if (event.error && typeof event.id === "number") {
          stdin.end();
          return;
        }
        if (event.id === 1 && event.result) {
          send({ method: "initialized" });
          send({
            id: 2,
            method: "thread/start",
            params: {
              cwd,
              ephemeral: true,
              sandbox: "read-only",
              approvalPolicy: "never",
              ...(model ? { model } : {}),
            },
          });
        } else if (
          event.id === 2 &&
          typeof event.result?.thread?.id === "string"
        ) {
          thread = event.result.thread.id;
          send({
            id: 3,
            method: "turn/start",
            params: {
              threadId: thread,
              input: [{ type: "text", text: prompt, text_elements: [] }],
              summary: "auto",
            },
          });
        } else if (event.id === 3) {
          turn = event.result?.turn?.id;
        }
        const p = event.params;
        if (
          !thread ||
          !turn ||
          p?.threadId !== thread ||
          (p.turnId ?? p.turn?.id) !== turn
        )
          return;
        if (event.method === "item/started" && p.item?.phase === "commentary") {
          commentary.add(p.item.id);
        } else if (
          event.method === "item/agentMessage/delta" &&
          typeof p.itemId === "string" &&
          !commentary.has(p.itemId) &&
          typeof p.delta === "string"
        ) {
          preview(p.itemId, p.delta);
        } else if (
          event.method === "item/completed" &&
          p.item?.type === "agentMessage" &&
          p.item.phase !== "commentary" &&
          typeof p.item.text === "string"
        ) {
          finalText = p.item.text;
          preview(p.item.id, finalText, true);
        } else if (
          event.method === "item/reasoning/summaryTextDelta" &&
          typeof p.delta === "string" &&
          summary.length < 2000
        ) {
          const part = `${p.itemId}:${p.summaryIndex}`;
          summary = (
            summary +
            (summary && part !== summaryPart ? "\n\n" : "") +
            p.delta
          ).slice(0, 2000);
          summaryPart = part;
          observe({ summary });
        } else if (event.method === "turn/completed") {
          completed = p.turn?.status === "completed";
          stdin.end();
        }
      },
    },
  );
  if (!completed || !finalText) throw new ProcessFailure("process_failed");
  if (Buffer.byteLength(finalText) > 256000)
    throw new ProcessFailure("output_limit");
  return JSON.parse(finalText) as unknown;
}
