"use client";
import { Select } from "./select";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import Markdown from "react-markdown";
import { useWorkspace, parse, request, Icon, Modal, stamp } from "./ui";
import {
  ContextPicker,
  contextKinds,
  emptySelection,
  type AgentSelection,
  type ContextKind,
} from "./agent-context-picker";
import type { ConversationProvider } from "../agents/configured";
import type { ModelCatalog } from "../agents/models";
import type { ConversationActivity } from "../agents/conversation-stream";
import type { Turn } from "../agents/conversations";

const providers = {
  codex: "Codex",
  claude: "Claude Code",
  antigravity: "Antigravity",
};
const starters = [
  {
    icon: "project",
    title: "Understand a project",
    description: "Make sense of the pieces you’re building.",
    prompt:
      "Help me understand a module in my project. Ask me what I’m building and which concepts I want to explore.",
  },
  {
    icon: "roadmap",
    title: "Plan my learning",
    description: "Turn a goal into a path forward.",
    prompt:
      "Help me plan a personal learning roadmap. Ask about my goal, current understanding, and available time before proposing a plan.",
  },
  {
    icon: "interview",
    title: "Prepare for an interview",
    description: "Find what to practise and where to focus.",
    prompt:
      "Help me prepare for a technical interview. Ask about the role and the skills or projects I want to practise explaining.",
  },
] as const;

const activityLabels = {
  preparing: "Preparing context…",
  thinking: "Thinking…",
  replying: "Writing reply…",
  checking: "Checking reply…",
};

const turnIssues: Partial<Record<string, string>> = {
  failed: "Reply failed",
  cancelled: "Cancelled",
  stale: "Context changed",
};

const antigravityErrors: Partial<Record<string, string>> = {
  not_installed: "Kynetic couldn't find the Antigravity CLI (agy) on PATH.",
  process_failed:
    "Antigravity couldn't run this turn. Check that you're signed in to agy and that the selected model is available.",
  timeout:
    "Antigravity took too long to reply. Try again or select another Antigravity model.",
  invalid_output_or_provider_unavailable:
    "Antigravity didn't return a complete reply. Try again or select another Antigravity model.",
};

function AgentReply({ turn }: { turn: Turn }) {
  const { reload } = useWorkspace();
  const running = turn.status === "queued" || turn.status === "running";
  const [activity, setActivity] = useState<ConversationActivity>();
  useEffect(() => {
    if (!running) return;
    const stream = new EventSource(
      `/api/conversation-progress?turn=${turn.id}`,
    );
    stream.onmessage = (event) =>
      setActivity(parse<ConversationActivity>(event.data));
    const settle = () => {
      stream.close();
      void reload().catch(() => setActivity(undefined));
    };
    stream.addEventListener("settled", settle);
    return () => stream.close();
  }, [turn.id, running, reload]);

  const reply = running ? activity?.text : turn.response;
  return (
    <>
      {running && (
        <p className="agent-working" role="status">
          {
            activityLabels[
              activity?.stage ??
                (turn.status === "queued" ? "preparing" : "thinking")
            ]
          }
        </p>
      )}
      {(running || turn.status === "succeeded") &&
        !!activity?.summary.trim() && (
          <details className="agent-reasoning">
            <summary>Reasoning summary</summary>
            <p>{activity.summary}</p>
          </details>
        )}
      {reply && (
        <div className="agent-response-text" aria-live="off">
          <Markdown
            skipHtml
            disallowedElements={["img"]}
            urlTransform={(url) => (/^https:\/\//i.test(url) ? url : undefined)}
            components={{
              a: ({ href, children }) =>
                href ? (
                  <a href={href} target="_blank" rel="noreferrer">
                    {children}
                  </a>
                ) : (
                  <span>{children}</span>
                ),
            }}
          >
            {reply}
          </Markdown>
        </div>
      )}
    </>
  );
}

export function AgentPage({ conversationId }: { conversationId?: string }) {
  const { s, act, busy } = useWorkspace();
  const c = s.conversations.find((x) => x.id === conversationId);
  const [message, setMessage] = useState("");
  const [edit, setEdit] = useState<{
    turnId: string;
    message: string;
    key: string;
  }>();
  const [contextOpen, setContextOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selection, setSelection] = useState<AgentSelection>(emptySelection);
  const [draft, setDraft] = useState<AgentSelection>(emptySelection);
  const [picker, setPicker] = useState<ContextKind | null>(null);
  const [starter, setStarter] = useState<(typeof starters)[number] | null>(
    null,
  );
  const [details, setDetails] = useState("");
  const [profile, setProfile] = useState(c?.profile || "");
  const [model, setModel] = useState(c?.model || "");
  const [customModel, setCustomModel] = useState(false);
  const [catalog, setCatalog] = useState<ModelCatalog | null>(null);
  const [modelRetry, setModelRetry] = useState(0);
  const choices = useRef<
    Partial<
      Record<
        ConversationProvider,
        { model: string; profile: string; custom: boolean }
      >
    >
  >({});
  const [sending, setSending] = useState(false);
  const sendLock = useRef(false);
  const dropup = useRef<HTMLDivElement>(null);
  const contextButton = useRef<HTMLButtonElement>(null);
  const [provider, setProvider] = useState<ConversationProvider>(() => {
    if (c) return c.provider;
    const preferred = s.preferences
      ? parse<{ defaultAgent?: string }>(s.preferences).defaultAgent
      : "codex";
    return preferred === "claude" || preferred === "antigravity"
      ? preferred
      : "codex";
  });
  useEffect(() => {
    let current = true;
    setCatalog(null);
    const timer = setTimeout(() => {
      void request<ModelCatalog>({
        op: "conversation.models",
        provider,
        profile,
      })
        .then((result) => {
          if (current) setCatalog(result);
        })
        .catch(() => {
          if (current) setCatalog({ models: [], source: "unavailable" });
        });
    }, 200);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [provider, profile, modelRetry]);
  const modelInput = useRef<HTMLInputElement>(null);
  const messages = useRef<HTMLDivElement>(null);
  const pending = useRef<{ id?: string; key: string }>({
    key: crypto.randomUUID(),
  });
  const turns = s.conversationTurns.filter((t) => t.conversation_id === c?.id);
  const running = turns.some((t) => ["queued", "running"].includes(t.status));
  useEffect(() => {
    if (!running || !messages.current) return;
    const nearBottom = () =>
      document.documentElement.scrollHeight -
        window.innerHeight -
        window.scrollY <
      120;
    let follow = nearBottom();
    const onScroll = () => {
      follow = nearBottom();
    };
    const observer = new ResizeObserver(() => {
      if (follow) window.scrollTo(0, document.documentElement.scrollHeight);
    });
    observer.observe(messages.current);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [running]);
  const context = c
    ? { ...emptySelection, ...parse<AgentSelection>(c.context) }
    : selection;
  const contextNames = [
    ...context.moduleIds.map((id) => s.modules.find((m) => m.id === id)?.name),
    ...context.sourceIds.map(
      (id) => s.profileSources.find((source) => source.id === id)?.name,
    ),
    ...context.jobIds.map((id) => s.jobs.find((job) => job.id === id)?.title),
    ...context.documentIds.map(
      (id) => s.learningResources.find((doc) => doc.id === id)?.title,
    ),
    ...context.goalIds.map(
      (id) => s.goals.find((goal) => goal.id === id)?.title,
    ),
    ...context.roadmapIds.map(
      (id) => s.roadmaps.find((roadmap) => roadmap.id === id)?.title,
    ),
  ].filter(Boolean);
  const contextLabel = contextNames.length
    ? `Context · ${contextNames.length}`
    : "Context";
  const locked = busy || sending || !!pending.current.id || !!c;
  const openPicker = (kind: ContextKind) => {
    setDraft(context);
    setPicker(kind);
    setContextOpen(false);
  };
  useLayoutEffect(() => {
    if (!contextOpen || !dropup.current || !contextButton.current) return;
    const el = dropup.current;
    const position = () => {
      const rect = contextButton.current!.getBoundingClientRect();
      el.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - 312))}px`;
      el.style.top = `${Math.max(12, rect.top - el.offsetHeight - 10)}px`;
      el.style.maxHeight = `${Math.max(120, rect.top - 24)}px`;
    };
    el.showPopover();
    position();
    el.querySelector<HTMLButtonElement>("button")?.focus();
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      el.hidePopover();
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [contextOpen]);
  useEffect(() => {
    if (!contextOpen) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setContextOpen(false);
        contextButton.current?.focus();
      }
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [contextOpen]);
  async function send(text: string, selected = selection) {
    if (!text.trim() || busy || running || sendLock.current) return false;
    if (customModel && !modelInput.current?.reportValidity()) return false;
    sendLock.current = true;
    setSending(true);
    try {
      let id = c?.id || pending.current.id;
      if (!id) {
        const result = await act({
          op: "conversation.create",
          title: text.trim().split("\n")[0].slice(0, 150),
          provider,
          profile,
          model,
          ...selected,
        });
        if (!result?.id) return false;
        id = result.id;
        pending.current.id = id;
        setSelection(selected);
      }
      const result = await act(
        {
          op: "conversation.send",
          conversationId: id,
          key: pending.current.key,
          message: text.trim(),
          executeRequested: true,
          provider,
          profile,
          model,
        },
        c ? undefined : `/agent/${id}`,
      );
      if (!result) return false;
      setMessage("");
      pending.current = { key: crypto.randomUUID() };
      return true;
    } finally {
      sendLock.current = false;
      setSending(false);
    }
  }
  function cancelEdit() {
    const turnId = edit?.turnId;
    setEdit(undefined);
    requestAnimationFrame(() =>
      document.getElementById(`edit-${turnId}`)?.focus(),
    );
  }
  async function resendEdit() {
    const text = edit?.message.trim();
    if (!c || !edit || !text || busy || running || sendLock.current) return;
    sendLock.current = true;
    try {
      const result = await act({
        op: "conversation.send",
        conversationId: c.id,
        revisesTurnId: edit.turnId,
        key: edit.key,
        message: text,
        executeRequested: false,
      });
      if (!result?.id) return;
      setEdit(undefined);
      requestAnimationFrame(() => {
        document
          .getElementById(`turn-${result.id}`)
          ?.focus({ preventScroll: true });
        window.scrollTo(0, document.documentElement.scrollHeight);
      });
    } finally {
      sendLock.current = false;
    }
  }
  const conversations = s.conversations.filter((item) =>
    item.title.toLowerCase().includes(search.toLowerCase()),
  );

  if (conversationId && !c)
    return (
      <>
        <h1>Conversation unavailable</h1>
        <Link href="/agent" className="button secondary">
          New conversation
        </Link>
      </>
    );

  const composer = (
    <form
      className="agent-composer"
      onSubmit={async (event) => {
        event.preventDefault();
        await send(message);
      }}
    >
      <div className="agent-composer-row">
        <button
          ref={contextButton}
          type="button"
          className="agent-quiet-control"
          aria-label={contextLabel}
          title={contextLabel}
          aria-expanded={contextOpen}
          aria-controls="agent-context"
          onClick={() => setContextOpen(!contextOpen)}
        >
          <Icon name="plus" size={16} />
        </button>
        <textarea
          aria-label="Message"
          aria-keyshortcuts="Enter Shift+Enter"
          placeholder="Ask Kynetic"
          value={message}
          required
          maxLength={12000}
          rows={1}
          disabled={busy}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <button
          className="agent-send"
          aria-label={c ? `Send to ${providers[provider]}` : "Send message"}
          disabled={busy || sending || running || !message.trim()}
        >
          <Icon name="send" size={17} />
        </button>
      </div>
      <div className="agent-send-tools">
        <Select
          aria-label="Installed agent"
          name="provider"
          value={provider}
          disabled={busy || sending || running}
          onChange={(event) => {
            choices.current[provider] = {
              model,
              profile,
              custom: customModel,
            };
            const next = event.target.value as ConversationProvider;
            const saved = choices.current[next];
            setProvider(next);
            setModel(saved?.model || "");
            setProfile(saved?.profile || "");
            setCustomModel(saved?.custom || false);
            setCatalog(null);
          }}
        >
          {Object.entries(providers).map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Model"
          value={customModel ? "__custom" : model}
          disabled={busy || sending || running}
          onChange={(event) => {
            const selected = event.target.value;
            setCustomModel(selected === "__custom");
            setModel(selected === "__custom" ? "" : selected);
          }}
        >
          <option value="">Agent default</option>
          {(catalog?.models || []).map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
          {model &&
            !customModel &&
            !catalog?.models.some((option) => option.id === model) && (
              <option value={model}>{model}</option>
            )}
          <option value="__custom">Custom model…</option>
        </Select>
      </div>
      {customModel && (
        <label className="agent-custom-model">
          Custom model ID
          <input
            ref={modelInput}
            value={model}
            required
            maxLength={200}
            placeholder="Model ID from your agent"
            disabled={busy || sending || running}
            onChange={(event) => {
              event.target.setCustomValidity(
                /^(?:[a-zA-Z0-9][a-zA-Z0-9._:/\[\]()+@-]*)?$/.test(
                  event.target.value,
                )
                  ? ""
                  : "Use the model ID without spaces or command flags.",
              );
              setModel(event.target.value);
            }}
          />
        </label>
      )}
      {catalog === null ? (
        <p className="agent-model-note" role="status">
          Loading models…
        </p>
      ) : catalog.source === "unavailable" ? (
        <p className="agent-model-note" role="status">
          Model list unavailable.{" "}
          {catalog.reason || "Use agent default or a custom model."}{" "}
          <button
            type="button"
            className="agent-quiet-control"
            onClick={() => setModelRetry((n) => n + 1)}
          >
            Retry
          </button>
        </p>
      ) : null}
      <div
        ref={dropup}
        id="agent-context"
        className="agent-context-menu"
        popover="auto"
        onToggle={(event) => {
          if (event.newState === "closed") setContextOpen(false);
        }}
      >
        <div className="context-menu-heading">
          <strong>{c ? "Conversation context" : "Add context"}</strong>
          <button
            type="button"
            className="icon-button ghost"
            aria-label="Close context menu"
            onClick={() => {
              setContextOpen(false);
              contextButton.current?.focus();
            }}
          >
            <Icon name="close" size={14} />
          </button>
        </div>
        {contextKinds.map((kind) => (
          <button
            key={kind.id}
            type="button"
            className="context-menu-item"
            onClick={() => openPicker(kind.id)}
          >
            <Icon name={kind.icon} size={17} />
            <span>{kind.title}</span>
            <Icon name="arrow" size={14} />
          </button>
        ))}
      </div>
    </form>
  );

  return (
    <div className={`agent-surface ${c ? "has-conversation" : "is-new"}`}>
      <header className="agent-toolbar">
        <div className="agent-location">
          <Icon name="agent" size={17} />
          {c ? (
            <Link href="/agent" className="agent-home">
              Agent
            </Link>
          ) : (
            <h1>
              <Link href="/agent" className="agent-home">
                Agent
              </Link>
            </h1>
          )}
          <span className="agent-location-divider">/</span>
          <span className="agent-location-title" title={c?.title}>
            {c?.title || "New conversation"}
          </span>
        </div>
        <div className="agent-toolbar-actions">
          {c && (
            <Link href="/agent" className="agent-quiet-control">
              <Icon name="plus" size={15} />
              New chat
            </Link>
          )}
          <button
            className="agent-quiet-control"
            onClick={() => setHistoryOpen(true)}
          >
            <Icon name="history" size={16} />
            <span>History</span>
          </button>
        </div>
      </header>

      {!c ? (
        <div className="agent-welcome">
          <div className="agent-greeting">
            <div className="agent-emblem" aria-hidden="true">
              <Icon name="agent" size={30} />
            </div>
            <h2>Where would you like to go next?</h2>
            <p>A question, a project, a new direction. Start here.</p>
          </div>
          {composer}
          <div className="agent-starters" aria-label="Conversation starters">
            {starters.map((starter) => (
              <button
                key={starter.title}
                className="agent-starter"
                disabled={busy || sending}
                onClick={() => {
                  setDraft(context);
                  setStarter(starter);
                  setPicker(
                    starter.icon === "project"
                      ? "projects"
                      : starter.icon === "roadmap"
                        ? "goals"
                        : "jobs",
                  );
                  setDetails("");
                }}
              >
                <Icon name={starter.icon} size={18} />
                <strong>{starter.title}</strong>
                <span>{starter.description}</span>
              </button>
            ))}
          </div>
          <section
            className="agent-recent"
            aria-labelledby="agent-recent-title"
          >
            <div className="agent-recent-heading">
              <h2 id="agent-recent-title">Recent chats</h2>
              {s.conversations.length > 3 && (
                <button
                  className="agent-quiet-control"
                  onClick={() => setHistoryOpen(true)}
                >
                  View all
                </button>
              )}
            </div>
            {s.conversations.slice(0, 3).map((item) => (
              <Link
                className="agent-recent-chat"
                key={item.id}
                href={`/agent/${item.id}`}
              >
                <Icon name="chat" size={16} />
                <span title={item.title}>{item.title}</span>
                <time dateTime={item.created}>{stamp(item.created)}</time>
                <Icon name="arrow" size={15} />
              </Link>
            ))}
            {!s.conversations.length && (
              <p className="small-empty">
                Your chats will appear here after your first message.
              </p>
            )}
          </section>
        </div>
      ) : (
        <div className="agent-thread">
          <h1>{c.title}</h1>
          <div className="agent-messages" ref={messages}>
            {!turns.length && (
              <div className="agent-thread-empty">
                <Icon name="chat" size={25} />
                <p>This conversation is ready for your first message.</p>
              </div>
            )}
            {turns.map((turn) => (
              <article
                className="agent-turn"
                id={`turn-${turn.id}`}
                tabIndex={-1}
                key={turn.id}
              >
                {edit?.turnId === turn.id ? (
                  <form
                    className="agent-message-edit"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void resendEdit();
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape" && !busy) cancelEdit();
                    }}
                  >
                    <textarea
                      autoFocus
                      aria-label="Edit message"
                      rows={3}
                      maxLength={12000}
                      value={edit.message}
                      disabled={busy}
                      onChange={(event) =>
                        setEdit({
                          ...edit,
                          message: event.target.value,
                          key: crypto.randomUUID(),
                        })
                      }
                    />
                    <div className="agent-edit-actions">
                      <button
                        type="button"
                        className="secondary"
                        disabled={busy}
                        onClick={cancelEdit}
                      >
                        Cancel
                      </button>
                      <button
                        disabled={
                          busy ||
                          running ||
                          !edit.message.trim() ||
                          edit.message.trim() === turn.message
                        }
                      >
                        Save and resend
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="agent-user-row">
                    <button
                      type="button"
                      id={`edit-${turn.id}`}
                      className="icon-button agent-quiet-control"
                      aria-label="Edit message"
                      title="Edit message"
                      disabled={busy || sending || running || !!edit}
                      onClick={() => {
                        setEdit({
                          turnId: turn.id,
                          message: turn.message,
                          key: crypto.randomUUID(),
                        });
                      }}
                    >
                      <Icon name="edit" size={15} />
                    </button>
                    <div className="agent-user-message">
                      <span className="sr-only">You</span>
                      <p>{turn.message}</p>
                      {turn.original_turn_id && <small>Edited</small>}
                    </div>
                  </div>
                )}
                <div className="agent-response">
                  <div className="agent-response-heading">
                    <Icon name="agent" size={17} />
                    <span>{providers[turn.provider || c.provider]}</span>
                    <span
                      className="agent-turn-model"
                      title={
                        turn.model
                          ? `Requested model: ${turn.model}`
                          : "Uses the agent's native model configuration"
                      }
                    >
                      {turn.model || "Agent default"}
                    </span>
                    {turnIssues[turn.status] && (
                      <span className="agent-turn-status" role="status">
                        {turnIssues[turn.status]}
                      </span>
                    )}
                  </div>
                  {turn.error && (
                    <p className="error-text">
                      {turn.provider === "antigravity"
                        ? (antigravityErrors[turn.error] ?? turn.error)
                        : turn.error}
                    </p>
                  )}
                  <AgentReply turn={turn} />
                  {turn.status === "succeeded" &&
                    parse<{ operation: string; reason: string }[]>(
                      turn.actions || "[]",
                    ).map((action, index) => {
                      const receipt = s.actionReceipts.find(
                        (r) =>
                          r.turn_id === turn.id && r.action_index === index,
                      );
                      return (
                        <section className="agent-action" key={index}>
                          <p>{action.reason}</p>
                          <details>
                            <summary>Inspect proposed action</summary>
                            <pre>{action.operation}</pre>
                          </details>
                          {receipt ? (
                            <p>Actual action result: {receipt.result}</p>
                          ) : (
                            <button
                              className="secondary"
                              disabled={busy}
                              onClick={() =>
                                void act({
                                  op: "conversation.apply",
                                  turnId: turn.id,
                                  index,
                                })
                              }
                            >
                              Apply this reviewed action
                            </button>
                          )}
                        </section>
                      );
                    })}
                  {["queued", "running"].includes(turn.status) ? (
                    <button
                      className="secondary"
                      onClick={() =>
                        void act({ op: "conversation.cancel", turnId: turn.id })
                      }
                    >
                      Cancel agent turn
                    </button>
                  ) : (
                    ["failed", "cancelled", "stale"].includes(turn.status) && (
                      <button
                        className="secondary"
                        disabled={busy}
                        onClick={() =>
                          void act({
                            op: "conversation.retry",
                            turnId: turn.id,
                          })
                        }
                      >
                        Retry with current context
                      </button>
                    )
                  )}
                </div>
              </article>
            ))}
          </div>
          <div className="agent-thread-composer">{composer}</div>
        </div>
      )}

      {picker && (
        <Modal
          title={starter ? starter.title : "Choose context"}
          onClose={() => {
            setPicker(null);
            setStarter(null);
          }}
        >
          <form
            className="agent-context-dialog"
            onSubmit={async (event) => {
              event.preventDefault();
              if (starter) {
                const selectedNames = [
                  ...draft.moduleIds.map(
                    (id) => s.modules.find((m) => m.id === id)?.name,
                  ),
                  ...draft.sourceIds.map(
                    (id) => s.profileSources.find((d) => d.id === id)?.name,
                  ),
                  ...draft.documentIds.map(
                    (id) => s.learningResources.find((d) => d.id === id)?.title,
                  ),
                  ...draft.goalIds.map(
                    (id) => s.goals.find((g) => g.id === id)?.title,
                  ),
                  ...draft.roadmapIds.map(
                    (id) => s.roadmaps.find((r) => r.id === id)?.title,
                  ),
                  ...draft.jobIds.map(
                    (id) => s.jobs.find((j) => j.id === id)?.title,
                  ),
                ].filter(Boolean);
                const prompt = `${starter.prompt}${selectedNames.length ? `\nFocus on my selected context: ${selectedNames.join(", ")}.` : ""}${details.trim() ? `\n${details.trim()}` : ""}`;
                if (await send(prompt, draft)) {
                  setPicker(null);
                  setStarter(null);
                }
              } else {
                setSelection(draft);
                setPicker(null);
              }
            }}
          >
            <p>
              {starter
                ? "Choose relevant context, add what you want to focus on, and start the conversation."
                : c
                  ? "This conversation uses the context selected when it started. Start a new conversation to change it."
                  : "Choose the context your installed agent can use."}
            </p>
            <ContextPicker
              selection={draft}
              onChange={setDraft}
              kind={picker}
              onKindChange={setPicker}
              disabled={locked}
            />
            {starter && (
              <label>
                {starter.icon === "project"
                  ? "What would you like to understand?"
                  : starter.icon === "roadmap"
                    ? "What do you want to learn?"
                    : "What interview are you preparing for?"}
                <textarea
                  value={details}
                  onChange={(event) => setDetails(event.target.value)}
                  maxLength={4000}
                  placeholder="Add a goal, question, or focus (optional)…"
                />
              </label>
            )}
            <p className="context-help">
              {Object.values(draft).flat().length} selected · Goal, roadmap, and
              task state is included for app control.{" "}
              {starter && "You can also start without saved context."}
            </p>
            <div className="context-dialog-footer">
              {starter && (
                <span className="agent-provider-label">
                  Sends to {providers[provider]}
                </span>
              )}
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setPicker(null);
                  setStarter(null);
                }}
              >
                Cancel
              </button>
              <button type="submit" disabled={busy || sending}>
                {sending
                  ? "Sending…"
                  : starter
                    ? "Start conversation"
                    : c
                      ? "Done"
                      : "Use selected context"}
                {starter && <Icon name="send" size={15} />}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {historyOpen && (
        <Modal
          title="Conversation history"
          onClose={() => setHistoryOpen(false)}
        >
          <label className="agent-history-search">
            Search conversations
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Find a conversation…"
            />
          </label>
          <div className="history-list">
            {conversations.map((item) => (
              <div className="agent-history-row" key={item.id}>
                <Link
                  className="session-card"
                  href={`/agent/${item.id}`}
                  onClick={() => setHistoryOpen(false)}
                >
                  <Icon name="chat" size={17} />
                  <span>
                    <strong>{item.title}</strong>
                    <small>
                      {providers[item.provider]} · {stamp(item.created)}
                    </small>
                  </span>
                  <Icon name="arrow" size={15} />
                </Link>
                <button
                  type="button"
                  className="secondary danger-text"
                  aria-label={`Delete ${item.title}`}
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Delete “${item.title}” and its action records?`,
                      )
                    )
                      void act(
                        { op: "conversation.remove", conversationId: item.id },
                        item.id === c?.id ? "/agent" : undefined,
                      );
                  }}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
          {!conversations.length && (
            <p className="small-empty">
              {search
                ? "No conversations match your search."
                : "Your conversations will appear here after your first message."}
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}
