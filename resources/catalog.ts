import type { Question, TopicId } from "../src/modules/types";
export const topics: {
  id: TopicId;
  title: string;
  prerequisites: TopicId[];
  criterion: string;
  url: string;
  section: string;
}[] = [
  {
    id: "http",
    title: "HTTP requests",
    prerequisites: [],
    criterion: "Distinguish safe reads from state-changing requests.",
    url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview",
    section: "HTTP flow",
  },
  {
    id: "csrf",
    title: "Request forgery protection",
    prerequisites: ["http"],
    criterion: "Explain the limits of SameSite cookies.",
    url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie#samesitesamesite-value",
    section: "SameSite",
  },
  {
    id: "typescript",
    title: "Type narrowing",
    prerequisites: [],
    criterion: "Recognize how discriminated unions narrow.",
    url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions",
    section: "Discriminated unions",
  },
  {
    id: "retries",
    title: "Retries and failure",
    prerequisites: [],
    criterion: "Recognize why delivery can repeat.",
    url: "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/",
    section: "Retries and side effects",
  },
  {
    id: "idempotency",
    title: "Idempotent operations",
    prerequisites: ["retries"],
    criterion: "Choose duplicate-safe side-effect handling.",
    url: "https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/",
    section: "Reducing client complexity with idempotent API design",
  },
  {
    id: "sql",
    title: "Database transactions",
    prerequisites: [],
    criterion: "Understand atomic updates and rollback.",
    url: "https://www.sqlite.org/lang_transaction.html",
    section: "Transactions",
  },
];
// One bounded concept adapted from the reference catalog; see docs/source-plan.md.
export const questions: Question[] = [
  {
    id: "http-safe-1",
    version: 1,
    topic: "http",
    type: "choice",
    prompt: "Which operation belongs in a safe HTTP GET handler?",
    options: ["Read a saved module", "Delete a project", "Charge a card"],
    correct: 0,
    criterion: topics[0].criterion,
    explanation:
      "GET is intended for retrieval without requested state changes.",
  },
  {
    id: "csrf-cookie-1",
    version: 1,
    topic: "csrf",
    type: "choice",
    prompt: "What does SameSite=Strict do for a session cookie?",
    options: [
      "Encrypt the cookie",
      "Withhold it on cross-site requests, including incoming navigations",
      "Replace all server authorization checks",
    ],
    correct: 1,
    criterion: topics[1].criterion,
    explanation:
      "SameSite controls cross-site cookie sending; it does not replace authorization or protect against every same-site threat.",
  },
  {
    id: "ts-union-1",
    version: 1,
    topic: "typescript",
    type: "choice",
    prompt: "How can a switch narrow a discriminated union?",
    options: [
      "Cast every value to any",
      "Use a shared literal tag and check unhandled cases with never",
      "Read an interface at runtime",
    ],
    correct: 1,
    criterion: topics[2].criterion,
    explanation:
      "A common literal tag lets control-flow analysis narrow each branch. A never check can expose omitted variants.",
  },
  {
    id: "retry-delivery-1",
    version: 1,
    topic: "retries",
    type: "choice",
    prompt:
      "A worker commits a side effect but crashes before acknowledging the job. What can happen?",
    options: [
      "The queue can redeliver the job",
      "The side effect is automatically rolled back",
      "The job can never repeat",
    ],
    correct: 0,
    criterion: topics[3].criterion,
    explanation:
      "A missing acknowledgement can cause redelivery even when a previous side effect succeeded.",
  },
  {
    id: "idempotent-1",
    version: 1,
    topic: "idempotency",
    type: "choice",
    prompt: "Which design makes a retried payment request safer?",
    options: [
      "Retry forever with a new request ID",
      "Record a stable operation key atomically with the effect",
      "Sleep one second before each request",
    ],
    correct: 1,
    criterion: topics[4].criterion,
    explanation:
      "Atomically recording an operation key and its effect allows duplicate requests to return the original outcome.",
  },
  {
    id: "sql-atomic-1",
    version: 1,
    topic: "sql",
    type: "choice",
    prompt:
      "Two related writes must both succeed or both be undone. What boundary should contain them?",
    options: [
      "Two independent network requests",
      "One database transaction",
      "A reading-completion checkbox",
    ],
    correct: 1,
    criterion: topics[5].criterion,
    explanation:
      "A transaction groups related changes so failures can roll them back together.",
  },
];
export const catalogReview = {
  date: "2026-11-07",
  source:
    "Small manually reviewed public catalog. Reachability checked during build; no ongoing availability guarantee.",
  language: "English",
  cost: "Free",
  effort: "5–15 minutes per section (estimate)",
};
