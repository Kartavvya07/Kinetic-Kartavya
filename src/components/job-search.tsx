"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type Ref } from "react";
import type { Operation } from "../modules/contracts";
import type { JobSearchResult } from "../server/job-listings";
import { Select } from "./select";
import { Icon, request, useWorkspace } from "./ui";

type Search = Extract<Operation, { op: "job.search" }>;
type Filters = Required<
  Pick<Search, "keywords" | "location" | "skill" | "workplace">
>;
const emptyFilters: Filters = {
  keywords: "",
  location: "",
  skill: "",
  workplace: "any",
};
const textFilters = [
  { name: "location", label: "Location", placeholder: "City or country" },
  { name: "skill", label: "Skill", placeholder: "e.g. TypeScript" },
] as const;
const workplaceLabels = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On-site",
};

export function JobSearch({
  keywordRef,
}: {
  keywordRef: Ref<HTMLInputElement>;
}) {
  const { s, act, busy } = useWorkspace();
  const [filters, setFilters] = useState(emptyFilters);
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<{ query: Search; message: string }>();
  const [result, setResult] = useState<{
    query: Search;
    data: JobSearchResult;
  }>();
  const pending = useRef<ReturnType<typeof setTimeout>>(undefined);
  const active = useRef<AbortController | null>(null);
  const results = useRef<HTMLHeadingElement>(null);
  const filterId = useId();
  useEffect(
    () => () => {
      clearTimeout(pending.current);
      active.current?.abort();
    },
    [],
  );

  async function search(query: Search) {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setLoading(true);
    setFailure(undefined);
    try {
      const data = await request<JobSearchResult>(query, controller.signal);
      if (controller.signal.aborted) return;
      setResult({ query, data });
      results.current?.focus();
    } catch (reason) {
      if (!controller.signal.aborted) {
        setFailure({
          query,
          message:
            reason instanceof Error ? reason.message : "Job search failed.",
        });
      }
    } finally {
      if (active.current === controller) {
        active.current = null;
        setLoading(false);
      }
    }
  }
  function cancel() {
    clearTimeout(pending.current);
    active.current?.abort();
    active.current = null;
    setLoading(false);
  }
  function updateFilters(next: Filters, debounce = false) {
    setFilters(next);
    cancel();
    setResult(undefined);
    setFailure(undefined);
    const query: Search = {
      op: "job.search",
      keywords: next.keywords.trim(),
      company: "",
      location: next.location.trim(),
      skill: next.skill.trim(),
      workplace: next.workplace,
      page: 1,
    };
    if (debounce) {
      setLoading(true);
      pending.current = setTimeout(() => void search(query), 350);
    } else {
      void search(query);
    }
  }
  const hasFilters =
    filters.keywords ||
    filters.location ||
    filters.skill ||
    filters.workplace !== "any";
  const page = result?.query.page ?? 1;
  const pages = result
    ? Math.ceil(result.data.total / result.data.pageSize)
    : 0;

  return (
    <section
      id="job-search"
      className="job-search"
      aria-labelledby="job-search-heading"
    >
      <h2 id="job-search-heading" className="section-heading">
        Find open roles
      </h2>
      <p className="section-description">
        Search public listings from selected employers.
      </p>
      <div role="search" aria-label="Job listings">
        <div className="job-search-query">
          <Icon name="search" size={19} />
          <input
            ref={keywordRef}
            name="keywords"
            type="search"
            maxLength={120}
            aria-label="Role or company"
            placeholder="Search by role or company"
            value={filters.keywords}
            onChange={(event) =>
              updateFilters({ ...filters, keywords: event.target.value }, true)
            }
          />
        </div>
        <div className="job-search-toolbar">
          <div className="job-search-filters">
            {textFilters.map(({ name, label, placeholder }) => {
              const id = `${filterId}-${name}`;
              const selected = filters[name].trim();
              return (
                <div className="job-text-filter" key={name}>
                  <button
                    type="button"
                    className="job-filter-pill"
                    data-filtered={!!selected}
                    popoverTarget={id}
                  >
                    <span>{selected ? `${label}: ${selected}` : label}</span>
                    <Icon name="chevron" size={13} />
                  </button>
                  <div
                    id={id}
                    popover="auto"
                    className="job-filter-popover"
                    onToggle={(event) => {
                      if (event.newState === "open")
                        event.currentTarget.querySelector("input")?.focus();
                    }}
                  >
                    <input
                      name={name}
                      type="search"
                      aria-label={label}
                      placeholder={placeholder}
                      maxLength={100}
                      value={filters[name]}
                      onChange={(event) =>
                        updateFilters(
                          { ...filters, [name]: event.target.value },
                          true,
                        )
                      }
                      onKeyDown={(event) => {
                        if (
                          (event.key === "Enter" || event.key === "Escape") &&
                          !event.nativeEvent.isComposing
                        ) {
                          event.preventDefault();
                          event.currentTarget.parentElement?.hidePopover();
                        }
                      }}
                    />
                  </div>
                </div>
              );
            })}
            <Select
              name="workplace"
              className={
                filters.workplace === "any" ? "" : "job-filter-selected"
              }
              aria-label="Work arrangement"
              value={filters.workplace}
              onChange={(event) => {
                const workplace = event.target.value as Search["workplace"];
                if (workplace !== filters.workplace)
                  updateFilters({ ...filters, workplace });
              }}
            >
              <option value="any">Work arrangement</option>
              {Object.entries(workplaceLabels).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <button
            type="button"
            className="ghost job-search-clear"
            disabled={!hasFilters}
            onClick={() => updateFilters(emptyFilters)}
          >
            Clear
          </button>
        </div>
      </div>
      <div className="job-search-feedback">
        <p className="muted job-search-status" role="status">
          {loading
            ? "Searching job boards…"
            : result
              ? `${result.data.total} ${result.data.total === 1 ? "listing" : "listings"} found.${result.data.unavailable ? ` ${result.data.unavailable} job ${result.data.unavailable === 1 ? "board is" : "boards are"} temporarily unavailable.` : ""}`
              : ""}
        </p>
        {loading && (
          <button type="button" className="ghost" onClick={cancel}>
            Cancel search
          </button>
        )}
      </div>
      {failure && (
        <div className="job-search-feedback">
          <p className="error" role="alert">
            {failure.message}
          </p>
          <button
            type="button"
            className="secondary"
            onClick={() => void search(failure.query)}
          >
            Try again
          </button>
        </div>
      )}
      {result && (
        <div aria-busy={loading}>
          <h3 ref={results} tabIndex={-1}>
            Search results
          </h3>
          {result.data.listings.length === 0 ? (
            <p className="muted">
              {result.data.total
                ? "This page has no listings. Go back to the previous page."
                : "No listings match these filters. Try a broader search or remove a filter."}
            </p>
          ) : (
            <ul className="job-search-results">
              {result.data.listings.map((job) => {
                const saved = s.jobs.find(
                  (item) =>
                    item.listing_id === job.id || item.source_url === job.url,
                );
                return (
                  <li key={job.id}>
                    <div className="job-result-heading">
                      <div>
                        <h4>{job.title}</h4>
                        <p className="muted">
                          {[
                            job.company,
                            job.location,
                            job.workplace && workplaceLabels[job.workplace],
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      {saved ? (
                        <Link
                          className="button secondary"
                          href={`/jobs/${saved.id}`}
                        >
                          Open saved job
                        </Link>
                      ) : (
                        <button
                          className="secondary"
                          disabled={busy || loading || !job.description}
                          aria-label={`Save job: ${job.title} at ${job.company}`}
                          onClick={() =>
                            void act(
                              {
                                op: "job.import",
                                listingId: job.id,
                                revision: job.revision,
                              },
                              (saved) => `/jobs/${saved.id}`,
                            )
                          }
                        >
                          Save job
                        </button>
                      )}
                    </div>
                    <div className="job-result-links">
                      <a href={job.url} target="_blank" rel="noreferrer">
                        View posting <Icon name="external" size={13} />
                      </a>
                      {job.description && (
                        <details>
                          <summary>Job description</summary>
                          <p className="pre-wrap">{job.description}</p>
                          {job.descriptionTruncated && (
                            <p className="muted">
                              Open the posting to read the full description.
                            </p>
                          )}
                        </details>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {(pages > 1 || page > 1) && (
            <div className="job-search-pagination">
              <button
                className="secondary"
                disabled={loading || page === 1}
                onClick={() => void search({ ...result.query, page: page - 1 })}
              >
                Previous
              </button>
              <span className="muted">
                Page {page}
                {page <= pages ? ` of ${pages}` : ""}
              </span>
              <button
                className="secondary"
                disabled={loading || page >= pages}
                onClick={() => void search({ ...result.query, page: page + 1 })}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
