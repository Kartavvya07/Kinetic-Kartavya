"use client";
import { Select } from "./select";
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
import { Icon, type IconName } from "./icons";
export { Icon, type IconName } from "./icons";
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
  roadmapId?: string;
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
export async function request<T = Result>(
  operation: Operation,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch("/api/action", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(operation),
    signal,
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.error || "Request failed. Please retry.");
  return data as T;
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
  icon?: IconName;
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
      <Select id="assistance" name="assistance" defaultValue="unknown">
        <option value="unknown">Unknown / not declared</option>
        <option value="none">No help</option>
        <option value="notes">Notes or documentation</option>
        <option value="ai">AI or other coaching</option>
      </Select>
    </div>
  );
}
