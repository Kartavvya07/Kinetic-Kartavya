"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Select } from "./select";
import {
  Icon,
  Modal,
  PageHeader,
  useWorkspace,
  stamp,
  type Result,
} from "./ui";
import { SourcesPage, ResourceTools } from "./source-resource-views";
import type { DocumentCategory } from "../modules/documents";
export const categoryLabels: Record<DocumentCategory, string> = {
  resume: "Resume",
  job_description: "Job description",
  learning: "Learning material",
  other: "Other",
};
export function DocumentUpload({
  onUploaded,
  onCancel,
  onBusyChange,
}: {
  onUploaded: (result: Result) => void;
  onCancel?: () => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const { reload } = useWorkspace();
  const [file, setFile] = useState<File | null>(null),
    [dragging, setDragging] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const choose = (candidate?: File) => {
    setError("");
    if (!candidate) return;
    if (candidate.size === 0 || candidate.size > 5_000_000) {
      setError("Choose a nonempty document up to 5 MB.");
      return;
    }
    if (!/\.(pdf|docx|txt|md|markdown)$/i.test(candidate.name)) {
      setError("Choose a PDF, DOCX, TXT or Markdown file.");
      return;
    }
    setFile(candidate);
  };
  return (
    <form
      className="document-upload-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!file || busy) return;
        setBusy(true);
        onBusyChange?.(true);
        setError("");
        const current = new AbortController();
        controller.current = current;
        try {
          const response = await fetch("/api/documents/upload", {
            method: "POST",
            headers: {
              "content-type": file.type || "application/octet-stream",
              "x-document-name": encodeURIComponent(file.name),
            },
            body: file,
            signal: current.signal,
          });
          const result = await response.json();
          if (!response.ok)
            throw new Error(result.error || "Upload failed. Try again.");
          await reload();
          setFile(null);
          onUploaded(result);
        } catch (e) {
          if (!current.signal.aborted)
            setError(
              e instanceof Error ? e.message : "Upload failed. Try again.",
            );
        } finally {
          onBusyChange?.(false);
          if (!current.signal.aborted) setBusy(false);
        }
      }}
    >
      <label
        className={`document-dropzone${dragging ? " dragging" : ""}${busy ? " disabled" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!busy) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (busy) return;
          if (e.dataTransfer.files.length !== 1) {
            setError("Add one document at a time.");
            return;
          }
          choose(e.dataTransfer.files[0]);
        }}
      >
        <input
          type="file"
          aria-label="Choose document"
          accept=".pdf,.docx,.txt,.md,.markdown"
          disabled={busy}
          onChange={(e) => choose(e.target.files?.[0])}
        />
        <span className="document-upload-symbol">
          <Icon name="file" size={28} />
        </span>
        <strong>{file ? file.name : "Drop a document here"}</strong>
        <span>
          {file
            ? `${(file.size / 1000).toFixed(1)} KB · Click to choose another file`
            : "or click to choose a file"}
        </span>
        <small>PDF, DOCX, TXT or Markdown · Up to 5 MB</small>
      </label>
      <p className="document-upload-note">
        Your document is saved locally and categorized automatically. Relevant
        passages are used by your configured agent. Local indexing may download
        its model the first time.
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {busy && <p role="status">Uploading and reading your document…</p>}
      <div className="form-actions">
        {onCancel && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              controller.current?.abort();
              onCancel();
            }}
          >
            Cancel
          </button>
        )}
        <button disabled={!file || busy}>
          {busy ? "Adding document…" : "Add document"}
        </button>
      </div>
    </form>
  );
}
export function DocumentsPage({
  sourceId,
  selectionId,
  libraryId,
}: {
  sourceId?: string;
  selectionId?: string;
  libraryId?: string;
}) {
  const { s, act, busy } = useWorkspace();
  const query = useSearchParams();
  const [upload, setUpload] = useState(query.get("add") === "document"),
    [discovery, setDiscovery] = useState(query.get("view") === "discover"),
    [filter, setFilter] = useState("all"),
    [search, setSearch] = useState("");
  if (sourceId) return <SourcesPage sourceId={sourceId} />;
  if (selectionId) return <ResourceTools selectionId={selectionId} />;
  const library = s.learningResources.find((r) => r.id === libraryId);
  if (libraryId)
    return (
      <>
        <Link href="/resources" className="detail-back">
          <Icon name="back" size={14} /> All documents
        </Link>
        <PageHeader title={library?.title || "Document unavailable"} />
        {library && (
          <>
            <p className="muted">
              Learning material · {library.chunks.length} sections ·{" "}
              {stamp(library.created)}
            </p>
            {s.resourceSelections
              .filter((r) => r.resource_id === library.id)
              .map((r) => (
                <p key={r.id}>
                  <Link href={`/resources/${r.id}`}>
                    Notes: {r.chunk.heading}
                  </Link>
                </p>
              ))}
            {library.chunks.map((c) => (
              <section className="document-passage" key={c.id}>
                <h2>{c.heading}</h2>
                <a href={c.locator} target="_blank" rel="noreferrer">
                  Open source
                </a>
              </section>
            ))}
            <button
              className="secondary"
              disabled={busy}
              onClick={() =>
                void act(
                  { op: "resource.remove", resourceId: library.id },
                  "/resources",
                )
              }
            >
              Remove document and saved sections
            </button>
          </>
        )}
      </>
    );
  const documents = [
    ...s.profileSources.map((source) => {
      const metadata = s.documents.find((d) => d.source_id === source.id);
      return {
        id: source.id,
        title: source.name,
        category:
          metadata?.category ||
          ((source.kind === "resume" ? "resume" : "other") as DocumentCategory),
        href: `/resources/documents/${source.id}`,
        status: metadata?.status || "queued",
        error: metadata?.error,
        included: !!source.included,
        date: source.created,
        revision: source.revision,
        uploaded: true,
      };
    }),
    ...s.learningResources.map((doc) => ({
      id: doc.id,
      title: doc.title,
      category: "learning" as DocumentCategory,
      href: `/resources/library/${doc.id}`,
      status: "saved",
      error: null,
      included: true,
      date: doc.created,
      revision: 0,
      uploaded: false,
    })),
  ];
  const matching = documents.filter(
    (d) =>
      (filter === "all" || d.category === filter) &&
      d.title.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <div className="documents-page">
      <PageHeader
        title="Documents"
        description="Your resumes, job descriptions and learning material, ready when you need them."
      >
        <button onClick={() => setUpload(true)}>
          <Icon name="plus" size={15} />
          Add a document
        </button>
      </PageHeader>
      <div className="documents-toolbar">
        <label className="documents-search">
          <Icon name="search" size={16} />
          <input
            aria-label="Search documents"
            placeholder="Search documents…"
            value={search}
            maxLength={150}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <Select
          aria-label="Document category"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All types</option>
          {Object.entries(categoryLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </Select>
        <span className="muted">
          {matching.length} {matching.length === 1 ? "document" : "documents"}
        </span>
      </div>
      {matching.length ? (
        <div className="document-library">
          {matching.map((doc) => (
            <article className="document-library-row" key={doc.id}>
              <span className="document-type-symbol">
                <Icon
                  name={
                    doc.category === "resume"
                      ? "profile"
                      : doc.category === "job_description"
                        ? "briefcase"
                        : doc.category === "learning"
                          ? "book"
                          : "file"
                  }
                  size={22}
                />
              </span>
              <Link
                className="document-row-main"
                href={doc.href}
                aria-label={`Open ${doc.title}`}
              >
                <strong>{doc.title}</strong>
                <small>
                  {categoryLabels[doc.category]} · {stamp(doc.date)} ·{" "}
                  {!doc.included
                    ? "Excluded from context"
                    : doc.status === "ready"
                      ? "Ready"
                      : doc.status === "saved"
                        ? "Saved"
                        : doc.status === "failed"
                          ? "Indexing failed"
                          : doc.status === "indexing"
                            ? "Indexing…"
                            : "Waiting to index"}
                </small>
              </Link>
              {doc.error && doc.uploaded && (
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() =>
                    void act({
                      op: "document.retry",
                      sourceId: doc.id,
                      revision: doc.revision,
                    })
                  }
                >
                  Retry indexing
                </button>
              )}
              <Icon name="arrow" size={16} />
            </article>
          ))}
        </div>
      ) : (
        <div className="documents-empty">
          <Icon name="file" size={34} />
          <h2>
            {documents.length ? "No matching documents" : "Make it personal"}
          </h2>
          <p>
            {documents.length
              ? "Try a different category or search."
              : "Add a resume, job description or notes to give your learning some context."}
          </p>
          {documents.length ? (
            <button
              className="secondary"
              onClick={() => {
                setFilter("all");
                setSearch("");
              }}
            >
              Clear filters
            </button>
          ) : (
            <button className="secondary" onClick={() => setUpload(true)}>
              <Icon name="plus" size={15} />
              Add a document
            </button>
          )}
        </div>
      )}
      <div className="documents-secondary-actions">
        <button className="ghost" onClick={() => setDiscovery(true)}>
          <Icon name="search" size={14} /> Find learning material
        </button>
      </div>
      {upload && (
        <Modal title="Add a document" onClose={() => setUpload(false)}>
          <DocumentUpload
            onCancel={() => setUpload(false)}
            onUploaded={() => setUpload(false)}
          />
        </Modal>
      )}
      {discovery && (
        <Modal
          title="Find learning material"
          onClose={() => setDiscovery(false)}
        >
          <ResourceTools />
        </Modal>
      )}
    </div>
  );
}
