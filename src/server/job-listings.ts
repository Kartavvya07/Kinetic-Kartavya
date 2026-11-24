import { load } from "cheerio";
import { z } from "zod";
import type { Operation } from "../modules/contracts";
import { digest, DomainError } from "./files";

const boards = {
  greenhouse: {
    stripe: "Stripe",
    airbnb: "Airbnb",
    figma: "Figma",
    inmobi: "InMobi",
    vercel: "Vercel",
    grafanalabs: "Grafana Labs",
  },
  lever: { palantir: "Palantir", wealthfront: "Wealthfront" },
  ashby: {
    linear: "Linear",
    ramp: "Ramp",
    notion: "Notion",
    temporal: "Temporal",
  },
};
const endpoints = {
  greenhouse: (board: string) =>
    `https://boards-api.greenhouse.io/v1/boards/${board}/jobs?content=true`,
  lever: (board: string) =>
    `https://api.lever.co/v0/postings/${board}?mode=json`,
  ashby: (board: string) =>
    `https://api.ashbyhq.com/posting-api/job-board/${board}`,
};
type Provider = keyof typeof endpoints;
const catalog = (Object.keys(boards) as Provider[]).flatMap((provider) =>
  Object.entries(boards[provider]).map(([board, company]) => ({
    key: `${provider}-${board}`,
    company,
    provider,
    url: endpoints[provider](board),
  })),
);
type Board = (typeof catalog)[number];

const pageSize = 10;
const maxDescription = 20_000;
const sourceId = z.string().regex(/^[\w-]{1,100}$/);
const optionalText = z.string().nullish();
const greenhouseJob = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  location: z.object({ name: optionalText }).nullish(),
  absolute_url: z.string(),
  content: optionalText,
  updated_at: optionalText,
  first_published: optionalText,
});
const leverJob = z.object({
  id: sourceId,
  text: z.string(),
  categories: z
    .object({
      location: optionalText,
      allLocations: z.array(z.string()).max(100).nullish(),
    })
    .nullish(),
  workplaceType: optionalText,
  hostedUrl: z.string(),
  descriptionPlain: optionalText,
  additionalPlain: optionalText,
  lists: z
    .array(z.object({ text: optionalText, content: optionalText }))
    .max(100)
    .nullish(),
  createdAt: z.number().nullish(),
});
const ashbyJob = z.object({
  id: sourceId,
  title: z.string(),
  location: optionalText,
  secondaryLocations: z
    .array(z.object({ location: optionalText }))
    .max(100)
    .nullish(),
  workplaceType: optionalText,
  isRemote: z.boolean().nullish(),
  isListed: z.boolean(),
  jobUrl: z.string(),
  descriptionPlain: optionalText,
  publishedAt: optionalText,
});
const envelope = z.object({ jobs: z.array(z.unknown()).max(1500) });

function htmlText(content: string) {
  // Greenhouse can wrap the entire HTML fragment in HTML entities.
  const html =
    /&lt;[a-z]/i.test(content) && !/<[a-z]/i.test(content)
      ? load(content, {}, false).root().text()
      : content;
  const $ = load(html, {}, false);
  $("script,style,noscript,iframe").remove();
  $("br,p,li,div,h1,h2,h3,h4,h5,h6,blockquote,tr").after("\n");
  return $.root().text();
}
function postingUrl(raw: string) {
  if (raw.length > 2048) return undefined;
  const url = URL.parse(raw);
  if (url?.protocol !== "https:" || url.username || url.password || url.port)
    return undefined;
  url.hash = "";
  return url.href;
}
type Workplace = "remote" | "hybrid" | "onsite";
function workplace(
  explicit: string | null | undefined,
  location: string,
  remote?: boolean | null,
): Workplace | null {
  switch (explicit?.toLowerCase().replace(/[\s_-]/g, "")) {
    case "remote":
      return "remote";
    case "hybrid":
      return "hybrid";
    case "onsite":
    case "inoffice":
      return "onsite";
  }
  if (remote || /(?:^|[,(;–—]|\s-\s)\s*remote\b/i.test(location))
    return "remote";
  if (/(?:^|[,(;–—]|\s-\s)\s*hybrid\b/i.test(location)) return "hybrid";
  if (/(?:^|[,(;–—]|\s-\s)\s*(?:on[- ]?site|in[- ]office)\b/i.test(location))
    return "onsite";
  return null;
}
type ListingFields = {
  id: string;
  title: string;
  location: string;
  workplace: Workplace | null;
  url: string;
  description: string;
  updated: number;
};
function fields(provider: Provider, raw: unknown): ListingFields | undefined {
  if (provider === "greenhouse") {
    const { data: job } = greenhouseJob.safeParse(raw);
    if (!job) return;
    const location = job.location?.name ?? "";
    return {
      id: String(job.id),
      title: job.title,
      location,
      workplace: workplace(null, location),
      url: job.absolute_url,
      description: htmlText(job.content ?? ""),
      updated: Date.parse(job.first_published || job.updated_at || ""),
    };
  }
  if (provider === "lever") {
    const { data: job } = leverJob.safeParse(raw);
    if (!job) return;
    const location = [
      ...new Set(
        [
          job.categories?.location,
          ...(job.categories?.allLocations ?? []),
        ].filter(Boolean),
      ),
    ].join(" · ");
    return {
      id: job.id,
      title: job.text,
      location,
      workplace: workplace(job.workplaceType, location),
      url: job.hostedUrl,
      description: [
        job.descriptionPlain,
        ...(job.lists ?? []).flatMap((list) => [
          list.text,
          htmlText(list.content ?? ""),
        ]),
        job.additionalPlain,
      ]
        .filter(Boolean)
        .join("\n"),
      updated: job.createdAt ?? 0,
    };
  }
  const { data: job } = ashbyJob.safeParse(raw);
  if (!job?.isListed) return;
  const location = [
    ...new Set(
      [
        job.location,
        ...(job.secondaryLocations ?? []).map((place) => place.location),
      ].filter(Boolean),
    ),
  ].join(" · ");
  return {
    id: job.id,
    title: job.title,
    location,
    workplace: workplace(job.workplaceType, location, job.isRemote),
    url: job.jobUrl,
    description: job.descriptionPlain ?? "",
    updated: Date.parse(job.publishedAt ?? ""),
  };
}
export type JobListing = {
  id: string;
  revision: string;
  title: string;
  company: string;
  location: string;
  workplace: Workplace | null;
  url: string;
  description: string;
  descriptionTruncated: boolean;
};
function normalize(board: Board, raw: unknown) {
  const job = fields(board.provider, raw);
  if (!job) return;
  const url = postingUrl(job.url),
    title = job.title.replace(/\s+/g, " ").trim().slice(0, 150);
  if (!url || !title) return;
  const description = job.description
    .split(/\r?\n/)
    .map((line) => line.replace(/[^\S\r\n]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
  const listing = {
    id: `${board.key}:${job.id}`,
    title,
    company: board.company,
    location: job.location.replace(/\s+/g, " ").trim().slice(0, 600),
    workplace: job.workplace,
    url,
    description: description.slice(0, maxDescription).trimEnd(),
    descriptionTruncated: description.length > maxDescription,
  };
  return {
    ...listing,
    revision: digest(listing),
    updated: job.updated || 0,
    searchable: [listing.title, board.company, listing.description]
      .join("\n")
      .toLowerCase(),
  };
}
type BoardListing = NonNullable<ReturnType<typeof normalize>>;
export type JobSearchResult = {
  listings: JobListing[];
  total: number;
  unavailable: number;
  pageSize: number;
};

export class JobListings {
  private cache = new Map<
    string,
    { expires: number; listings: BoardListing[] }
  >();
  private pending = new Map<string, Promise<BoardListing[]>>();

  constructor(private readonly fetchBoard = fetch) {}

  private async download(board: Board) {
    const response = await this.fetchBoard(board.url, {
      redirect: "error",
      signal: AbortSignal.timeout(7000),
      headers: { accept: "application/json" },
    });
    if (
      !response.ok ||
      !response.body ||
      !/^application\/json\b/i.test(response.headers.get("content-type") ?? "")
    ) {
      await response.body?.cancel();
      throw new Error("Job board unavailable.");
    }
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8_000_000) {
        await reader.cancel();
        throw new Error("Job board response exceeded the limit.");
      }
      chunks.push(value);
    }
    const payload: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    const rows =
      board.provider === "lever"
        ? envelope.shape.jobs.parse(payload)
        : envelope.parse(payload).jobs;
    const listings = rows
      .map((row) => normalize(board, row))
      .filter((row) => row !== undefined);
    this.cache.set(board.key, { listings, expires: Date.now() + 5 * 60_000 });
    return listings;
  }
  private load(board: Board) {
    const cached = this.cache.get(board.key);
    if (cached && cached.expires > Date.now())
      return Promise.resolve(cached.listings);
    if (cached) this.cache.delete(board.key);
    const pending = this.pending.get(board.key);
    if (pending) return pending;
    const request = this.download(board).finally(() =>
      this.pending.delete(board.key),
    );
    this.pending.set(board.key, request);
    return request;
  }
  async search(
    input: Extract<Operation, { op: "job.search" }>,
  ): Promise<JobSearchResult> {
    const company = input.company.toLowerCase(),
      location = input.location.toLowerCase(),
      keywords = input.keywords.toLowerCase().split(/\s+/).filter(Boolean);
    const skill = input.skill?.trim();
    const skillMatch =
      skill &&
      new RegExp(
        "(?<![\\p{L}\\p{N}_+#])" +
          skill.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+") +
          "(?![\\p{L}\\p{N}_+#])",
        "iu",
      );
    const selected = catalog.filter((board) =>
      board.company.toLowerCase().includes(company),
    );
    const feeds = await Promise.allSettled(
      selected.map((board) => this.load(board)),
    );
    const unavailable = feeds.filter(
      (feed) => feed.status === "rejected",
    ).length;
    if (unavailable && unavailable === selected.length)
      throw new DomainError(
        "Job boards could not be reached. Try searching again.",
        502,
      );
    const matches = feeds
      .flatMap((feed) => (feed.status === "fulfilled" ? feed.value : []))
      .filter(
        (job) =>
          job.location.toLowerCase().includes(location) &&
          (input.workplace === "any" || input.workplace === job.workplace) &&
          keywords.every((keyword) => job.searchable.includes(keyword)) &&
          (!skillMatch ||
            skillMatch.test(job.title) ||
            skillMatch.test(job.description)),
      )
      .map((job) => ({
        job,
        titleMatches: keywords.filter((keyword) =>
          job.title.toLowerCase().includes(keyword),
        ).length,
      }))
      .sort(
        (a, b) =>
          b.titleMatches - a.titleMatches ||
          b.job.updated - a.job.updated ||
          a.job.id.localeCompare(b.job.id),
      );
    const deduped = new Map<string, BoardListing>();
    for (const { job } of matches) {
      if (!deduped.has(job.url)) deduped.set(job.url, job);
    }
    const offset = (input.page - 1) * pageSize;
    const listings = [...deduped.values()]
      .slice(offset, offset + pageSize)
      .map(({ searchable, updated, ...listing }) => {
        void searchable;
        void updated;
        return listing;
      });
    return { listings, total: deduped.size, unavailable, pageSize };
  }
  async forImport(listingId: string, revision: string) {
    const board = catalog.find(
      (entry) => entry.key === listingId.split(":")[0],
    );
    if (!board)
      throw new DomainError("Job listing not found. Search again.", 404);
    const listings = await this.load(board).catch(() => {
      throw new DomainError(
        "The job board could not be reached. Try again.",
        502,
      );
    });
    const listing = listings.find((job) => job.id === listingId);
    if (!listing || listing.revision !== revision)
      throw new DomainError(
        "This listing changed or closed. Search again to see current listings.",
        409,
      );
    if (!listing.description)
      throw new DomainError("This listing has no description to save.");
    return listing;
  }
}
