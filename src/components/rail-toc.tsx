"use client";

import * as React from "react";

export type RailTocItem = {
  id: string;
  label: string;
  depth?: number;
  meta?: string;
  status?: "active" | "draft" | "paused" | "completed" | "archived" | "review";
};

const RAIL_X = 5;
const LABEL_GAP = 14;
const TRAVEL_SPRING = { stiffness: 140, damping: 26, mass: 0.6 };
const TURN_SPRING = { stiffness: 260, damping: 30, mass: 1 };
// Rail length the plane must back up before turning around, preventing scroll jitter flips.
const TURN_SLACK = 2;

const PLANE = "M12 2 20.5 21 12 17.5 3.5 21z";
// Cut away the rail and dots directly underneath the plane silhouette.
const PLANE_HOLE = 4;

const useIsoLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

type Point = { x: number; y: number };
type Geometry = { nodes: Point[]; d: string; width: number; height: number };

function buildPath(nodes: Point[]) {
  if (!nodes.length) return "";
  const points: Point[] = [{ x: nodes[0].x, y: 0 }, nodes[0]];
  for (let i = 1; i < nodes.length; i++) {
    const from = nodes[i - 1];
    const to = nodes[i];
    if (from.x !== to.x) {
      const bend = (to.y - from.y) * 0.3;
      points.push({ x: from.x, y: from.y + bend }, { x: to.x, y: to.y - bend });
    }
    points.push(to);
  }
  return points.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
}

// The rail runs strictly downward, so y is monotonic along path length.
function lengthAtY(path: SVGPathElement, total: number, y: number) {
  let lo = 0;
  let hi = total;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (path.getPointAtLength(mid).y < y) lo = mid;
    else hi = mid;
  }
  return hi;
}

function stepSpring(
  state: { value: number; velocity: number; target: number },
  params: { stiffness: number; damping: number; mass: number },
  dt: number,
) {
  const force = -params.stiffness * (state.value - state.target);
  const damping = -params.damping * state.velocity;
  const accel = (force + damping) / params.mass;
  state.velocity += accel * dt;
  state.value += state.velocity * dt;
  const settled =
    Math.abs(state.value - state.target) < 0.02 &&
    Math.abs(state.velocity) < 0.02;
  if (settled) {
    state.value = state.target;
    state.velocity = 0;
  }
  return settled;
}

function useReducedMotionPref() {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

export type RailTocProps = React.ComponentProps<"nav"> & {
  items: RailTocItem[];
  containerRef?: React.RefObject<HTMLElement | null>;
  offset?: number;
  indent?: number;
  title?: string;
};

export function RailToc({
  className,
  items,
  containerRef,
  offset = 88,
  indent = 14,
  title = "On this page",
  ...props
}: RailTocProps) {
  const reduceMotion = useReducedMotionPref();
  const maskId = `rail-toc-${React.useId().replace(/[^\w-]/g, "")}`;

  const listRef = React.useRef<HTMLUListElement>(null);
  const rowRefs = React.useRef<(HTMLLIElement | null)[]>([]);
  const pathRef = React.useRef<SVGPathElement>(null);
  const fillPathRef = React.useRef<SVGPathElement>(null);
  const planeRef = React.useRef<HTMLDivElement>(null);
  const holeRefs = React.useRef<(SVGCircleElement | null)[]>([]);

  const [geometry, setGeometry] = React.useState<Geometry>();
  const [reached, setReached] = React.useState(1);

  const lengths = React.useRef<number[]>([]);
  const total = React.useRef(0);
  const placed = React.useRef(false);
  const pinned = React.useRef<number | null>(null);
  const userScrolled = React.useRef(false);
  const facing = React.useRef<1 | -1>(1);
  const turnFrom = React.useRef(0);

  const travelState = React.useRef({ value: 0, velocity: 0, target: 0 });
  const headingState = React.useRef({ value: 180, velocity: 0, target: 180 });
  const rafRef = React.useRef<number | null>(null);
  const lastTimeRef = React.useRef<number | null>(null);

  const pose = React.useCallback((l: number, angleOverride?: number) => {
    const path = pathRef.current;
    const length = total.current;
    if (!path || !length) return;
    const clamped = Math.max(0, Math.min(length, l));
    const at = path.getPointAtLength(clamped);
    const behind = path.getPointAtLength(Math.max(0, clamped - 1));
    const ahead = path.getPointAtLength(Math.min(length, clamped + 1));

    holeRefs.current.forEach((hole) => {
      hole?.setAttribute("cx", `${at.x}`);
      hole?.setAttribute("cy", `${at.y}`);
    });

    const rawAngle =
      (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI +
      90 +
      (facing.current < 0 ? 180 : 0);
    const prevHeading = headingState.current.target;
    const unwrapped =
      rawAngle + 360 * Math.round((prevHeading - rawAngle) / 360);
    headingState.current.target = unwrapped;

    const displayAngle = angleOverride ?? headingState.current.value;
    if (planeRef.current) {
      planeRef.current.style.transform = `translate3d(${at.x}px, ${at.y}px, 0) rotate(${displayAngle}deg)`;
    }

    if (fillPathRef.current) {
      const progress = length > 0 ? clamped / length : 0;
      fillPathRef.current.style.strokeDasharray = `${length}`;
      fillPathRef.current.style.strokeDashoffset = `${length * (1 - progress)}`;
    }

    const nextReached = Math.max(
      1,
      lengths.current.filter((n) => n <= clamped + 0.5).length,
    );
    setReached((prev) => (prev === nextReached ? prev : nextReached));
  }, []);

  const startLoop = React.useCallback(() => {
    if (rafRef.current !== null) return;
    lastTimeRef.current = null;
    const tick = (now: number) => {
      const prev = lastTimeRef.current ?? now;
      lastTimeRef.current = now;
      const dt = Math.min(0.032, Math.max(0.001, (now - prev) / 1000));

      if (reduceMotion) {
        travelState.current.value = travelState.current.target;
        travelState.current.velocity = 0;
        pose(travelState.current.value);
        headingState.current.value = headingState.current.target;
        headingState.current.velocity = 0;
        pose(travelState.current.value, headingState.current.value);
        rafRef.current = null;
        return;
      }

      const travelDone = stepSpring(travelState.current, TRAVEL_SPRING, dt);
      pose(travelState.current.value, headingState.current.value);
      const turnDone = stepSpring(headingState.current, TURN_SPRING, dt);
      if (planeRef.current && pathRef.current && total.current > 0) {
        const clamped = Math.max(
          0,
          Math.min(total.current, travelState.current.value),
        );
        const at = pathRef.current.getPointAtLength(clamped);
        planeRef.current.style.transform = `translate3d(${at.x}px, ${at.y}px, 0) rotate(${headingState.current.value}deg)`;
      }

      if (travelDone && turnDone) {
        rafRef.current = null;
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [pose, reduceMotion]);

  React.useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const aim = React.useCallback(
    (next: number) => {
      const from = turnFrom.current;
      if ((next - from) * facing.current > 0) turnFrom.current = next;
      else if (Math.abs(next - from) > TURN_SLACK) {
        facing.current = facing.current > 0 ? -1 : 1;
        turnFrom.current = next;
      }
      travelState.current.target = next;
      startLoop();
    },
    [startLoop],
  );

  const sync = React.useCallback(() => {
    const nodes = lengths.current;
    if (!nodes.length) return;

    // A clicked heading holds the plane until user scroll input clears the pin.
    if (pinned.current !== null) {
      aim(nodes[pinned.current] ?? nodes[0]);
      return;
    }

    const scroller = containerRef?.current;
    const scrollTop = scroller ? scroller.scrollTop : window.scrollY;
    const viewHeight = scroller ? scroller.clientHeight : window.innerHeight;
    const scrollHeight = scroller
      ? scroller.scrollHeight
      : document.documentElement.scrollHeight;
    const originTop = scroller ? scroller.getBoundingClientRect().top : 0;

    // Anchor starts at the top edge and sweeps down near the bottom so all waypoints are reachable.
    const remaining = Math.max(0, scrollHeight - viewHeight - scrollTop);
    const line = Math.min(offset, scrollTop);
    const anchor = line + Math.max(0, viewHeight - line - remaining);

    const tops = items.map((item) => {
      const el = document.getElementById(item.id);
      return el ? el.getBoundingClientRect().top - originTop : Infinity;
    });

    let index = -1;
    for (let i = tops.length - 1; i >= 0; i--) {
      if (tops[i] <= anchor) {
        index = i;
        break;
      }
    }

    let next: number;
    if (index === -1) next = nodes[0];
    else if (index === nodes.length - 1) next = nodes[index];
    else {
      const span = tops[index + 1] - tops[index];
      const progress = span > 0 ? (anchor - tops[index]) / span : 0;
      next =
        nodes[index] +
        Math.min(1, Math.max(0, progress)) * (nodes[index + 1] - nodes[index]);
    }

    aim(next);
    if (!placed.current) {
      placed.current = true;
      travelState.current.value = next;
      travelState.current.velocity = 0;
      pose(next);
      headingState.current.value = headingState.current.target;
      headingState.current.velocity = 0;
      pose(next, headingState.current.value);
    }
  }, [containerRef, items, offset, aim, pose]);

  useIsoLayoutEffect(() => {
    const list = listRef.current;
    if (!list || !items.length) {
      setGeometry(undefined);
      lengths.current = [];
      total.current = 0;
      return;
    }

    const measure = () => {
      const nodes = items.map((item, i) => {
        const row = rowRefs.current[i];
        return {
          x: RAIL_X + (item.depth ?? 0) * indent,
          y: row ? row.offsetTop + row.offsetHeight / 2 : 0,
        };
      });
      setGeometry({
        nodes,
        d: buildPath(nodes),
        width: Math.max(...nodes.map((n) => n.x)) + RAIL_X + 4,
        height: list.offsetHeight,
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, [items, indent]);

  useIsoLayoutEffect(() => {
    const path = pathRef.current;
    if (!path || !geometry || !geometry.nodes.length) return;
    total.current = path.getTotalLength();
    lengths.current = geometry.nodes.map((n) =>
      lengthAtY(path, total.current, n.y),
    );
    if (pinned.current !== null && pinned.current >= lengths.current.length) {
      pinned.current = null;
    }
    sync();
    pose(travelState.current.value, headingState.current.value);
  }, [geometry, sync, pose]);

  React.useEffect(() => {
    const scroller = containerRef?.current ?? window;
    const onIntent = () => {
      userScrolled.current = true;
    };
    const onScroll = () => {
      if (pinned.current !== null && userScrolled.current) pinned.current = null;
      sync();
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    scroller.addEventListener("wheel", onIntent, { passive: true });
    scroller.addEventListener("touchstart", onIntent, { passive: true });
    scroller.addEventListener("pointerdown", onIntent);
    window.addEventListener("keydown", onIntent);
    window.addEventListener("resize", sync);
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      scroller.removeEventListener("wheel", onIntent);
      scroller.removeEventListener("touchstart", onIntent);
      scroller.removeEventListener("pointerdown", onIntent);
      window.removeEventListener("keydown", onIntent);
      window.removeEventListener("resize", sync);
    };
  }, [containerRef, sync]);

  const select = (index: number) => {
    const item = items[index];
    if (!item) return;
    const el = document.getElementById(item.id);
    if (!el) return;
    pinned.current = index;
    userScrolled.current = false;
    sync();
    const scroller = containerRef?.current;
    const top = scroller
      ? el.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top +
        scroller.scrollTop
      : el.getBoundingClientRect().top + window.scrollY;
    const behavior = reduceMotion ? "auto" : "smooth";
    (scroller ?? window).scrollTo({
      top: Math.max(0, top - offset),
      behavior,
    });
  };

  if (!items.length) return null;

  const active = Math.max(0, reached - 1);

  return (
    <nav
      data-slot="rail-toc"
      aria-label={title}
      className={["rail-toc", className].filter(Boolean).join(" ")}
      {...props}
    >
      <p data-slot="rail-toc-title" className="rail-toc-title">
        <svg
          viewBox="0 0 16 16"
          className="rail-toc-title-icon"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M2 4h12M2 8h8M2 12h10" />
        </svg>
        <span>{title}</span>
      </p>

      <ul ref={listRef} data-slot="rail-toc-list" className="rail-toc-list">
        {geometry && geometry.nodes.length > 0 && (
          <svg
            className="rail-toc-svg"
            width={geometry.width}
            height={geometry.height}
            aria-hidden="true"
          >
            <linearGradient
              id={`${maskId}-fade`}
              gradientUnits="userSpaceOnUse"
              x1={0}
              y1={0}
              x2={0}
              y2={Math.max(1, geometry.nodes[0].y - 4)}
            >
              <stop offset="0" stopColor="black" />
              <stop offset="1" stopColor="white" />
            </linearGradient>
            <mask
              id={maskId}
              maskUnits="userSpaceOnUse"
              x={-8}
              y={-8}
              width={geometry.width + 16}
              height={geometry.height + 16}
            >
              <rect
                x={-8}
                y={-8}
                width={geometry.width + 16}
                height={geometry.height + 16}
                fill={`url(#${maskId}-fade)`}
              />
              {geometry.nodes.map((node, i) => (
                <circle key={i} cx={node.x} cy={node.y} r={4} fill="black" />
              ))}
              <circle
                ref={(el) => {
                  holeRefs.current[0] = el;
                }}
                r={PLANE_HOLE}
                fill="black"
              />
            </mask>
            <mask
              id={`${maskId}-nodes`}
              maskUnits="userSpaceOnUse"
              x={-8}
              y={-8}
              width={geometry.width + 16}
              height={geometry.height + 16}
            >
              <rect
                x={-8}
                y={-8}
                width={geometry.width + 16}
                height={geometry.height + 16}
                fill="white"
              />
              <circle
                ref={(el) => {
                  holeRefs.current[1] = el;
                }}
                r={PLANE_HOLE}
                fill="black"
              />
            </mask>
            <g mask={`url(#${maskId})`}>
              <path
                ref={pathRef}
                d={geometry.d}
                fill="none"
                strokeWidth="1.25"
                strokeDasharray="2 5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="rail-toc-track"
              />
              <path
                ref={fillPathRef}
                d={geometry.d}
                fill="none"
                strokeWidth="1.4"
                strokeLinejoin="round"
                className="rail-toc-fill"
              />
            </g>
            <g mask={`url(#${maskId}-nodes)`}>
              {geometry.nodes.map((node, i) => {
                const covered = i < reached;
                return (
                  <circle
                    key={items[i]?.id ?? i}
                    cx={node.x}
                    cy={node.y}
                    r={covered ? 3.1 : 3.25}
                    strokeWidth="1.3"
                    className={`rail-toc-node ${covered ? "is-covered" : ""}`}
                  />
                );
              })}
            </g>
          </svg>
        )}

        {geometry && geometry.nodes.length > 0 && (
          <div
            ref={planeRef}
            data-slot="rail-toc-plane"
            className="rail-toc-plane"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="rail-toc-plane-svg">
              <path
                d={PLANE}
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}

        {items.map((item, i) => {
          const isActive = i === active;
          const isNested = (item.depth ?? 0) > 0;
          return (
            <li
              key={item.id}
              ref={(el) => {
                rowRefs.current[i] = el;
              }}
            >
              <button
                type="button"
                onClick={() => select(i)}
                aria-current={isActive ? "location" : undefined}
                className={`rail-toc-item ${isActive ? "is-active" : ""} ${isNested ? "is-nested" : ""}`}
                style={{
                  paddingLeft: RAIL_X + (item.depth ?? 0) * indent + LABEL_GAP,
                }}
              >
                <span className="rail-toc-item-label">{item.label}</span>
                {item.meta && (
                  <span
                    className={`rail-toc-item-meta ${item.status ? `is-${item.status}` : ""}`}
                  >
                    {item.meta}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default RailToc;
