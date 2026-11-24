"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type Ref } from "react";
import type { Operation } from "../modules/contracts";
import type { JobSearchResult } from "../server/job-listings";
import { Select } from "./select";
import { Icon, request, useWorkspace, value } from "./ui";

type Search = Extract<Operation, { op: "job.search" }>;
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    query: Search;
    data: JobSearchResult;
  }>();
  const active = useRef<AbortController | null>(null);
  const results = useRef<HTMLHeadingElement>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function search(query: Search) {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setLoading(true);
    setError("");
    if (query.page === 1) setResult(undefined);
    try {
      const data = await request<JobSearchResult>(query, controller.signal);
      if (controller.signal.aborted) return;
      setResult({ query, data });
      if (query.page > 1) results.current?.focus();
    } catch (reason) {
      if (!controller.signal.aborted) {
        setError(
          reason instanceof Error
            ? reason.message
            : "Job search failed. Try again.",
        );
      }
    } finally {
      if (active.current === controller) {
        active.current = null;
        setLoading(false);
      }
    }
  }
  function cancel() {
    active.current?.abort();
    active.current = null;
    setLoading(false);
  }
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
      <form
        className="job-search-fields"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void search({
            op: "job.search",
            keywords: value(form, "keywords"),
            company: value(form, "company"),
            location: value(form, "location"),
            workplace: value(form, "workplace") as Search["workplace"],
            page: 1,
          });
        }}
        onReset={() => {
          cancel();
          setResult(undefined);
          setError("");
        }}
      >
        <label>
          Keywords
          <input
            ref={keywordRef}
            name="keywords"
            type="search"
            maxLength={120}
            placeholder="Role or skill"
          />
        </label>
        <label>
          Company
          <input name="company" maxLength={100} placeholder="Any company" />
        </label>
        <label>
          Location
          <input
            name="location"
            maxLength={100}
            placeholder="City or country"
          />
        </label>
        <label>
          Work arrangement
          <Select
            name="workplace"
            aria-label="Work arrangement"
            defaultValue="any"
          >
            <option value="any">Any arrangement</option>
            {Object.entries(workplaceLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </label>
        <div className="job-search-actions">
          <button type="submit" className="secondary" disabled={loading}>
            Search
          </button>
          {loading ? (
            <button type="button" className="ghost" onClick={cancel}>
              Cancel search
            </button>
          ) : (
            <button type="reset" className="ghost">
              Clear
            </button>
          )}
        </div>
      </form>
      <p className="muted job-search-status" role="status">
        {loading
          ? "Searching job boards…"
          : result
            ? `${result.data.total} ${result.data.total === 1 ? "listing" : "listings"} found.${result.data.unavailable ? ` ${result.data.unavailable} job ${result.data.unavailable === 1 ? "board is" : "boards are"} temporarily unavailable.` : ""}`
            : ""}
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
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
                : "No listings match these filters. Try fewer keywords or a broader location."}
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
