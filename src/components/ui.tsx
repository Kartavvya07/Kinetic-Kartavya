"use client";
import {
  createContext,
  useContext,
  useRef,
  useEffect,
  useLayoutEffect,
  useState,
  useId,
  type ReactNode,
  type FormEvent,
} from "react";
import { createPortal } from "react-dom";
import type { View } from "../modules/service";
import type { AgentStatus } from "../agents/gateway";
import type { Operation } from "../modules/contracts";
export type State = View & {
  agents: AgentStatus[];
  nativeDirectoryPicker: boolean;
};
export type Result = {
  id?: string;
  taskId?: string;
  path?: string;
  ok?: boolean;
};
export type Act = (
  operation: Operation,
  to?: string | ((result: Result) => string),
) => Promise<Result | undefined>;
export const WorkspaceContext = createContext<{
  s: State;
  act: Act;
  busy: boolean;
  error: string;
  reload: () => Promise<void>;
}>({} as never);
export const useWorkspace = () => useContext(WorkspaceContext);
export const parse = <T,>(value: string): T => JSON.parse(value) as T;
export const value = (f: FormData, key: string) =>
  String(f.get(key) || "").trim();
export const stamp = (date: string) =>
  new Date(date).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
export const moduleUrl = (m: { id: string; project_id: string }) =>
  `/projects/${m.project_id}/modules/${m.id}`;
export async function request<T = Result>(operation: Operation): Promise<T> {
  const response = await fetch("/api/action", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(operation),
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.error || "Request failed. Please retry.");
  return data as T;
}
export function Icon({ name, size = 21 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    spark: (
      <>
        <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z" />
        <path d="m20 2 .5 1.5L22 4l-1.5.5L20 6l-.5-1.5L18 4l1.5-.5Z" />
      </>
    ),
    chart: (
      <>
        <path d="M4 3v17h17M8 15v-4m5 4V6m5 9V9" />
      </>
    ),
    activity: <path d="M2 12h5l3-8 4 16 3-8h5" />,
    alert: (
      <>
        <path d="m12 3 10 18H2Z" />
        <path d="M12 9v5m0 3v.5" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6m0-10v.5" />
      </>
    ),
    folder: (
      <path d="M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4m10-4v4M3 11h18" />
      </>
    ),
    book: (
      <>
        <path d="M12 5v16M3 4c4-1 6 0 9 2 3-2 5-3 9-2v15c-4-1-6 0-9 2-3-2-5-3-9-2Z" />
      </>
    ),
    briefcase: (
      <>
        <rect x="3" y="7" width="18" height="14" rx="2" />
        <path d="M8 7V4h8v3M3 12c5 4 13 4 18 0m-11 2h4" />
      </>
    ),
    code: <path d="m7 7-5 5 5 5m10-10 5 5-5 5m-3-14-4 22" />,
    settings: (
      <>
        <path d="m9 3-1 3-3 1 1 3-2 2 2 2-1 3 3 1 1 3h6l1-3 3-1-1-3 2-2-2-2 1-3-3-1-1-3Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    plus: <path d="M12 4v16M4 12h16" />,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    back: <path d="M20 12H4m6-6-6 6 6 6" />,
    close: <path d="m5 5 14 14M5 19 19 5" />,
    search: (
      <>
        <circle cx="10" cy="10" r="7" />
        <path d="m15 15 6 6" />
      </>
    ),
    list: (
      <>
        <path d="M9 5h12M9 12h12M9 19h12" />
        <circle cx="3" cy="5" r=".7" />
        <circle cx="3" cy="12" r=".7" />
        <circle cx="3" cy="19" r=".7" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    git: (
      <>
        <circle cx="6" cy="4" r="3" />
        <circle cx="6" cy="20" r="3" />
        <circle cx="19" cy="5" r="3" />
        <path d="M6 7v10m0-4c9 0 13-1 13-5" />
      </>
    ),
    file: (
      <>
        <path d="M5 3h9l5 5v13H5Z" />
        <path d="M14 3v6h5" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 6v6l4 3" />
      </>
    ),
    check: <path d="m4 12 5 5L20 6" />,
    circle: <circle cx="12" cy="12" r="9" />,
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V6a4 4 0 0 1 8 0v4" />
      </>
    ),
    chevron: <path d="m6 9 6 6 6-6" />,
    up: <path d="m6 15 6-6 6 6" />,
    external: (
      <>
        <path d="M14 3h7v7m0-7L10 14M10 4H4v16h16v-6" />
      </>
    ),
    terminal: (
      <>
        <path d="m4 5 6 6-6 6m9 1h7" />
      </>
    ),
    shield: <path d="M12 2 3 6v6c0 5 9 10 9 10s9-5 9-10V6Z" />,
    edit: (
      <>
        <path d="m14 4 6 6M4 20l5-1L21 7l-5-5L4 14Z" />
      </>
    ),
    dots: (
      <>
        <circle cx="4" cy="12" r="1" />
        <circle cx="12" cy="12" r="1" />
        <circle cx="20" cy="12" r="1" />
      </>
    ),
    checklist: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="m7 11 4 4 9-10" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="7" r="4" />
        <path d="M4 21v-3a8 8 0 0 1 16 0v3Z" />
      </>
    ),
    chat: <path d="M3 3h18v14H9l-6 4ZM7 7h10M7 12h6" />,
    layers: (
      <>
        <path d="m12 2 10 6-10 6L2 8Zm-9 11 9 6 9-6M3 17l9 6 9-6" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.file}
    </svg>
  );
}
export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children && <div className="header-actions">{children}</div>}
    </header>
  );
}
export function Empty({
  title,
  children,
  icon = "folder",
}: {
  title: string;
  children?: ReactNode;
  icon?: string;
}) {
  return (
    <div className="empty-state">
      <span className="empty-symbol">
        <Icon name={icon} size={27} />
      </span>
      <h2>{title}</h2>
      {children}
    </div>
  );
}
export function Tabs({
  items,
  active,
  onChange,
}: {
  items: string[];
  active: string;
  onChange: (tab: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const indicator = useRef<HTMLSpanElement>(null);
  const pointerChange = useRef(false);
  useLayoutEffect(() => {
    const bar = root.current,
      line = indicator.current;
    if (!bar || !line) return;
    function position(animate: boolean) {
      const tab = bar!.querySelector<HTMLButtonElement>(
        '[aria-selected="true"]',
      );
      if (!tab) return;
      const left = tab.offsetLeft,
        width = tab.offsetWidth;
      line!.style.transition = animate ? "" : "none";
      line!.style.transform = `translateX(${left}px) scaleX(${width})`;
      bar!.dataset.positioned = "true";
    }
    position(pointerChange.current);
    pointerChange.current = false;
    let firstResize = true;
    const observer = new ResizeObserver(() => {
      if (firstResize) {
        firstResize = false;
        return;
      }
      position(false);
    });
    observer.observe(bar);
    bar.querySelectorAll("[role=tab]").forEach((tab) => observer.observe(tab));
    return () => observer.disconnect();
  }, [active]);
  return (
    <div
      ref={root}
      className="tabs"
      role="tablist"
      aria-label="Page sections"
      onKeyDown={(event) => {
        const current = items.indexOf(active);
        const next =
          event.key === "ArrowRight"
            ? (current + 1) % items.length
            : event.key === "ArrowLeft"
              ? (current + items.length - 1) % items.length
              : event.key === "Home"
                ? 0
                : event.key === "End"
                  ? items.length - 1
                  : -1;
        if (next >= 0) {
          event.preventDefault();
          pointerChange.current = false;
          onChange(items[next]);
          root.current
            ?.querySelectorAll<HTMLButtonElement>("[role=tab]")
            [next]?.focus();
        }
      }}
    >
      <span ref={indicator} className="tab-indicator" aria-hidden="true" />
      {items.map((item) => (
        <button
          key={item}
          role="tab"
          tabIndex={active === item ? 0 : -1}
          aria-selected={active === item}
          className={active === item ? "selected" : ""}
          onPointerDown={() => {
            pointerChange.current = true;
          }}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
export function Modal({
  title,
  children,
  onClose,
  back,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  back?: () => void;
  wide?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const frame = useRef(0);
  function dismiss() {
    const el = dialog.current;
    if (!el || closeTimer.current) return;
    el.classList.remove("is-open");
    el.classList.add("is-closing");
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0
      : parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue(
            "--modal-close-dur",
          ),
        ) || 150;
    closeTimer.current = setTimeout(onClose, delay);
  }
  const { error } = useWorkspace();
  useEffect(() => {
    const el = dialog.current;
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    el?.showModal();
    frame.current = requestAnimationFrame(() => {
      if (el) {
        void el.offsetWidth;
        el.classList.add("is-open");
      }
    });
    return () => {
      cancelAnimationFrame(frame.current);
      if (closeTimer.current) clearTimeout(closeTimer.current);
      el?.close();
      requestAnimationFrame(() => {
        if (opener?.isConnected) opener.focus({ preventScroll: true });
      });
    };
  }, []);
  if (typeof document === "undefined") return null;
  return createPortal(
    <dialog
      ref={dialog}
      className={wide ? "modal t-modal wide" : "modal t-modal"}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const r = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < r.left ||
            event.clientX > r.right ||
            event.clientY < r.top ||
            event.clientY > r.bottom
          )
            dismiss();
        }
      }}
      aria-labelledby={titleId}
    >
      <div className="modal-heading">
        {back && (
          <button
            className="icon-button secondary"
            onClick={back}
            aria-label="Back"
          >
            <Icon name="back" />
          </button>
        )}
        <h2 id={titleId}>{title}</h2>
        <button
          className="icon-button ghost"
          onClick={dismiss}
          aria-label="Close dialog"
        >
          <Icon name="close" />
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {children}
    </dialog>,
    document.body,
  );
}
export function ActionForm({
  children,
  submit,
  label = "Save",
  cancel,
  onCancel,
}: {
  children: ReactNode;
  submit: (f: FormData) => Promise<unknown>;
  label?: string;
  cancel?: string;
  onCancel?: () => void;
}) {
  const { busy } = useWorkspace();
  const [localError, setLocalError] = useState("");
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLocalError("");
    try {
      await submit(new FormData(event.currentTarget));
    } catch (error) {
      setLocalError(
        error instanceof Error ? error.message : "Could not save. Retry.",
      );
    }
  }
  return (
    <form onSubmit={send}>
      <fieldset disabled={busy} className="form-fields">
        {children}
        {localError && (
          <p className="error" role="alert">
            {localError}
          </p>
        )}
        <div className="form-actions">
          {onCancel && (
            <button type="button" className="secondary" onClick={onCancel}>
              {cancel || "Cancel"}
            </button>
          )}
          <button type="submit">{busy ? "Saving…" : label}</button>
        </div>
      </fieldset>
    </form>
  );
}
export function Field({
  name,
  label,
  defaultValue = "",
  multiline = false,
  required = true,
  max = 2000,
  children,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  multiline?: boolean;
  required?: boolean;
  max?: number;
  children?: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {multiline ? (
        <textarea
          id={name}
          name={name}
          defaultValue={defaultValue}
          required={required}
          maxLength={max}
        />
      ) : (
        <input
          id={name}
          name={name}
          defaultValue={defaultValue}
          required={required}
          maxLength={max}
        />
      )}{" "}
      {children}
    </div>
  );
}
export function Assistance() {
  return (
    <div className="field">
      <label htmlFor="assistance">Assistance used (self-declared)</label>
      <select id="assistance" name="assistance" defaultValue="unknown">
        <option value="unknown">Unknown / not declared</option>
        <option value="none">No help</option>
        <option value="notes">Notes or documentation</option>
        <option value="ai">AI or other coaching</option>
      </select>
    </div>
  );
}
