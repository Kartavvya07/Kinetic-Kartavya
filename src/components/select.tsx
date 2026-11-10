"use client";

import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ReactElement,
  type SelectHTMLAttributes,
} from "react";
import { Icon } from "./icons";

type Option = { value: string; label: string; disabled?: boolean };
export function Select({
  children,
  value,
  defaultValue,
  onChange,
  id,
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  const options: Option[] = Children.toArray(children)
    .filter(isValidElement)
    .map((child) => {
      const option = child as ReactElement<{
        value?: string;
        children: string;
        disabled?: boolean;
      }>;
      return {
        value: String(option.props.value ?? option.props.children),
        label: Children.toArray(option.props.children).join(""),
        disabled: option.props.disabled,
      };
    });
  const [local, setLocal] = useState(
    String(defaultValue ?? options[0]?.value ?? ""),
  );
  const requested = String(value ?? local);
  const selected = options.some((option) => option.value === requested)
    ? requested
    : options[0]?.value || "";
  const [invalid, setInvalid] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const trigger = useRef<HTMLButtonElement>(null);
  const native = useRef<HTMLSelectElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const listId = useId();
  const typed = useRef({ text: "", time: 0 });
  const choose = (index: number) => {
    const option = options[index];
    if (!option || option.disabled || !native.current) return;
    setLocal(option.value);
    setInvalid(false);
    native.current.value = option.value;
    onChange?.({
      target: native.current,
      currentTarget: native.current,
    } as ChangeEvent<HTMLSelectElement>);
    setOpen(false);
    trigger.current?.focus();
  };
  useEffect(() => {
    const form = native.current?.form;
    const reset = () =>
      setLocal(String(defaultValue ?? options[0]?.value ?? ""));
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  });
  useLayoutEffect(() => {
    if (!open || !menu.current || !trigger.current) return;
    const el = menu.current;
    const position = () => {
      const rect = trigger.current!.getBoundingClientRect();
      const height = Math.min(280, el.scrollHeight);
      const above =
        rect.bottom + height + 8 > window.innerHeight ||
        !!trigger.current!.closest(".agent-send-tools");
      el.style.width = `${Math.min(Math.max(rect.width, 180), window.innerWidth - 24)}px`;
      el.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - Math.max(rect.width, 180) - 12))}px`;
      el.style.top = `${above ? Math.max(12, rect.top - height - 6) : rect.bottom + 6}px`;
      el.style.maxHeight = `${Math.min(280, above ? rect.top - 18 : window.innerHeight - rect.bottom - 18)}px`;
    };
    el.showPopover();
    position();
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      el.hidePopover();
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [open]);
  useEffect(() => {
    if (open)
      menu.current
        ?.querySelector('[data-active="true"]')
        ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);
  return (
    <span className={`custom-select ${className}`}>
      <button
        ref={trigger}
        id={id}
        type="button"
        role="combobox"
        aria-label={props["aria-label"]}
        aria-labelledby={props["aria-labelledby"]}
        aria-describedby={props["aria-describedby"]}
        aria-required={props.required}
        aria-invalid={invalid || undefined}
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        className="custom-select-trigger"
        disabled={props.disabled}
        onClick={() => {
          setActive(
            Math.max(
              0,
              options.findIndex((o) => o.value === selected),
            ),
          );
          setOpen(!open);
        }}
        onKeyDown={(event) => {
          if (event.key === "Tab") {
            setOpen(false);
            return;
          }
          if (event.key === "Escape") {
            if (open) {
              event.preventDefault();
              event.stopPropagation();
              setOpen(false);
            }
            return;
          }
          if (["Enter", " "].includes(event.key)) {
            event.preventDefault();
            if (open) choose(active);
            else {
              setActive(
                Math.max(
                  0,
                  options.findIndex((o) => o.value === selected),
                ),
              );
              setOpen(true);
            }
            return;
          }
          let next = -1;
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            next =
              event.key === "Home"
                ? 0
                : event.key === "End"
                  ? options.length - 1
                  : ((open
                      ? active
                      : options.findIndex((o) => o.value === selected)) +
                      (event.key === "ArrowUp" ? -1 : 1) +
                      options.length) %
                    options.length;
            for (let i = 0; options[next]?.disabled && i < options.length; i++)
              next =
                (next + (event.key === "ArrowUp" ? -1 : 1) + options.length) %
                options.length;
          } else if (
            event.key.length === 1 &&
            !event.ctrlKey &&
            !event.metaKey
          ) {
            typed.current.text =
              (Date.now() - typed.current.time < 700
                ? typed.current.text
                : "") + event.key.toLowerCase();
            typed.current.time = Date.now();
            next = options.findIndex(
              (o) =>
                !o.disabled &&
                o.label.toLowerCase().startsWith(typed.current.text),
            );
          }
          if (next >= 0) {
            setActive(next);
            setOpen(true);
          }
        }}
      >
        <span>
          {options.find((o) => o.value === selected)?.label ||
            "Choose an option"}
        </span>
        <Icon name="chevron" size={13} />
      </button>
      <div
        ref={menu}
        id={listId}
        popover="auto"
        role="listbox"
        aria-label={props["aria-label"] || "Options"}
        className="custom-select-menu"
        onToggle={(event) => {
          if (event.newState === "closed") setOpen(false);
        }}
      >
        {options.map((option, index) => (
          <button
            key={option.value}
            id={`${listId}-${index}`}
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={selected === option.value}
            disabled={option.disabled}
            data-active={active === index}
            onPointerMove={() => setActive(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => choose(index)}
          >
            <span>{option.label}</span>
            {selected === option.value && <Icon name="check" size={14} />}
          </button>
        ))}
      </div>
      <select
        {...props}
        aria-hidden="true"
        aria-label={undefined}
        aria-labelledby={undefined}
        aria-describedby={undefined}
        tabIndex={-1}
        ref={native}
        value={selected}
        onChange={(event) => {
          setLocal(event.target.value);
          onChange?.(event);
        }}
        onInvalid={(event) => {
          event.preventDefault();
          setInvalid(true);
          setOpen(true);
          trigger.current?.focus();
        }}
        style={{ display: "none" }}
      >
        {children}
      </select>
      {invalid && (
        <small className="custom-select-error" role="alert">
          Choose an option.
        </small>
      )}
    </span>
  );
}
