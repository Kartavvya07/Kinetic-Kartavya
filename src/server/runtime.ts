import http, { type IncomingMessage, type ServerResponse } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import {
  readFileSync,
  writeFileSync,
  unlinkSync,
  existsSync,
  mkdirSync,
  readdirSync,
  chmodSync,
} from "node:fs";
import { join } from "node:path";
import { backup } from "node:sqlite";
import { z } from "zod";
import { icons as technologyIcons } from "@iconify-json/devicon";
import { Store, json } from "./db";
import { LearningService } from "../modules/service";
import { Gateway } from "../agents/gateway";
import { operations } from "../modules/contracts";
import { DomainError } from "./files";
import { ProjectManager, browseDirectory, projectFiles } from "./projects";
const equal = (a: string, b: string) => {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
export function authorized(
  request: IncomingMessage,
  origin: string,
  session: string,
) {
  if (request.headers.host !== new URL(origin).host) return false;
  if (request.headers.origin && request.headers.origin !== origin) return false;
  if (
    request.headers["sec-fetch-site"] &&
    !["same-origin", "none"].includes(String(request.headers["sec-fetch-site"]))
  )
    return false;
  const cookie =
    request.headers.cookie
      ?.split(";")
      .map((c) => c.trim())
      .find((c) => c.startsWith("kynetic="))
      ?.slice(8) || "";
  return equal(cookie, session);
}
function send(res: ServerResponse, status: number, value: unknown) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(JSON.stringify(value));
}
async function body(request: IncomingMessage) {
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 128000) throw new DomainError("Request exceeds 128 KB.", 413);
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
}
export async function createRuntime(options: {
  store: Store;
  handler?: (req: IncomingMessage, res: ServerResponse) => Promise<void>;
  port?: number;
  lock?: boolean;
  browserAccess?: boolean;
  chooseDirectory?: () => Promise<string | null>;
}) {
  const { store } = options;
  const bootstrap = randomBytes(32).toString("hex"),
    session = randomBytes(32).toString("hex");
  let origin = "";
  const lockFile = join(store.directory, "runtime.json");
  if (options.lock && existsSync(lockFile)) {
    const previous = json<{ pid: number }>(readFileSync(lockFile, "utf8"));
    let alive = false;
    try {
      process.kill(previous.pid, 0);
      alive = true;
    } catch {}
    if (alive)
      throw new Error(
        "Kynetic is already running for this data directory. Use pnpm open.",
      );
  }
  const service = new LearningService(store),
    gateway = new Gateway(store, service);
  service.cancelDocumentRun = (runId) => {
    gateway.cancel(runId);
  };
  service.conversations.recover();
  service.adaptive.recover();
  service.resources.recover();
  service.documents.start();
  service.projectAnalysis.recover();
  const projects = new ProjectManager(store, service);
  const server = http.createServer(async (req, res) => {
    res.setHeader("referrer-policy", "no-referrer");
    res.setHeader("x-content-type-options", "nosniff");
    res.setHeader("x-frame-options", "DENY");
    const url = new URL(req.url || "/", origin);
    const requestOrigin =
      options.browserAccess &&
      req.headers.host === `localhost:${new URL(origin).port}`
        ? `http://${req.headers.host}`
        : origin;
    try {
      if (
        req.headers.host !== new URL(requestOrigin).host ||
        (req.headers.origin && req.headers.origin !== requestOrigin)
      ) {
        send(res, 403, { error: "Local origin rejected." });
        return;
      }
      if (url.pathname === "/connect" && req.method === "GET") {
        if (
          !equal(url.searchParams.get("key") || "", bootstrap) ||
          (req.headers["sec-fetch-site"] &&
            !["none", "same-origin"].includes(
              String(req.headers["sec-fetch-site"]),
            ))
        ) {
          send(res, 403, { error: "Open Kynetic through its local launcher." });
          return;
        }
        res.writeHead(303, {
          "set-cookie": `kynetic=${session}; HttpOnly; SameSite=Strict; Path=/`,
          location: "/today",
          "cache-control": "no-store",
        });
        res.end();
        return;
      }
      if (!authorized(req, requestOrigin, session)) {
        if (
          options.browserAccess &&
          req.method === "GET" &&
          req.headers["sec-fetch-mode"] === "navigate" &&
          req.headers["sec-fetch-dest"] === "document" &&
          ["none", "same-origin"].includes(
            String(req.headers["sec-fetch-site"]),
          ) &&
          !url.pathname.startsWith("/api/") &&
          !url.pathname.startsWith("/_next/")
        ) {
          res.writeHead(303, {
            "set-cookie": `kynetic=${session}; HttpOnly; SameSite=Strict; Path=/`,
            location: `${url.pathname}${url.search}`,
            "cache-control": "no-store",
          });
          res.end();
          return;
        }
        send(res, 401, {
          error: options.browserAccess
            ? "Open the app page in this browser to start a local session."
            : "Open this workspace with pnpm open or the desktop app.",
        });
        return;
      }
      if (url.pathname === "/api/state" && req.method === "GET") {
        send(res, 200, {
          ...(await service.view()),
          agents: gateway.statuses,
          nativeDirectoryPicker: !!options.chooseDirectory,
        });
        return;
      }
      const logo = /^\/api\/technology-logo\/([a-z0-9-]+)\.svg$/.exec(
        url.pathname,
      );
      if (logo && req.method === "GET") {
        const key = logo[1];
        const parent = technologyIcons.aliases?.[key]?.parent ?? key;
        const icon = Object.hasOwn(technologyIcons.icons, parent)
          ? technologyIcons.icons[parent]
          : undefined;
        if (!icon) {
          send(res, 404, { error: "Technology logo unavailable." });
          return;
        }
        const width = icon.width ?? technologyIcons.width ?? 16;
        const height = icon.height ?? technologyIcons.height ?? 16;
        res.writeHead(200, {
          "content-type": "image/svg+xml; charset=utf-8",
          "cache-control": "private, max-age=86400",
          "content-security-policy":
            "sandbox; default-src 'none'; style-src 'unsafe-inline'",
        });
        res.end(
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${icon.body}</svg>`,
        );
        return;
      }
      if (url.pathname === "/api/source-logo" && req.method === "GET") {
        const logoId = z.string().uuid().parse(url.searchParams.get("id"));
        const image = store.one<{ image: Uint8Array; mime: string }>(
          `
          SELECT l.image,l.mime FROM skill_logos l
          JOIN source_versions v ON v.id=l.source_version_id
          JOIN profile_sources s ON s.id=v.source_id
          WHERE l.id=? AND s.included=1 AND NOT EXISTS (
            SELECT 1 FROM source_versions latest WHERE latest.source_id=s.id AND latest.version>v.version
          )`,
          logoId,
        );
        if (!image) {
          send(res, 404, { error: "Technology logo unavailable." });
          return;
        }
        res.writeHead(200, {
          "content-type": image.mime,
          "cache-control": "no-store",
          "content-security-policy":
            "sandbox; default-src 'none'; style-src 'unsafe-inline'",
        });
        res.end(image.image);
        return;
      }
      if (
        url.pathname === "/api/conversation-progress" &&
        req.method === "GET"
      ) {
        const turn = z.string().uuid().parse(url.searchParams.get("turn"));
        res.writeHead(200, {
          "content-type": "text/event-stream; charset=utf-8",
          "cache-control": "no-store",
        });
        const unsubscribe = service.conversations.subscribe(
          turn,
          (activity) => {
            if (res.destroyed || res.writableEnded) return;
            if (!activity) res.end("event: settled\ndata: {}\n\n");
            else if (res.writableLength > 64000) res.destroy();
            else res.write(`data: ${JSON.stringify(activity)}\n\n`);
          },
        );
        res.once("close", unsubscribe);
        return;
      }
      if (url.pathname === "/api/documents/upload" && req.method === "POST") {
        if (req.headers.origin !== requestOrigin)
          throw new DomainError("Same-origin uploads are required.", 403);
        if (Number(req.headers["content-length"] || 0) > 5_000_000)
          throw new DomainError("Choose a document up to 5 MB.", 413);
        const chunks: Buffer[] = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 5_000_000)
            throw new DomainError("Choose a document up to 5 MB.", 413);
          chunks.push(chunk);
        }
        const controller = new AbortController();
        const cancel = () => {
          if (!res.writableEnded) controller.abort();
        };
        res.once("close", cancel);
        try {
          send(
            res,
            200,
            await service.documents.upload(
              decodeURIComponent(String(req.headers["x-document-name"] || "")),
              String(req.headers["content-type"] || ""),
              Buffer.concat(chunks),
              controller.signal,
            ),
          );
        } finally {
          res.off("close", cancel);
        }
        return;
      }
      if (url.pathname === "/api/source" && req.method === "GET") {
        send(
          res,
          200,
          service.sources.latest(
            z.string().uuid().parse(url.searchParams.get("id")),
          ),
        );
        return;
      }
      if (url.pathname === "/api/resource-search" && req.method === "GET") {
        send(
          res,
          200,
          service.resources.search(
            z.string().min(1).max(2000).parse(url.searchParams.get("q")),
          ),
        );
        return;
      }
      if (url.pathname === "/api/snapshot" && req.method === "GET") {
        send(
          res,
          200,
          service.snapshot(z.string().uuid().parse(url.searchParams.get("id"))),
        );
        return;
      }
      if (url.pathname === "/api/action" && req.method === "POST") {
        if (
          req.headers.origin !== requestOrigin ||
          !String(req.headers["content-type"]).startsWith("application/json")
        )
          throw new DomainError("Same-origin JSON requests are required.", 403);
        const action = operations.parse(await body(req));
        let result: unknown;
        if (action.op === "directory.browse")
          result = await browseDirectory(action.path);
        else if (action.op === "directory.pick") {
          if (!options.chooseDirectory)
            throw new DomainError("Use the folder browser in this window.");
          result = { path: await options.chooseDirectory() };
        } else if (action.op === "project.files")
          result = await projectFiles(
            service,
            action.projectId,
            action.directory,
          );
        else if (action.op === "project.create")
          result = await projects.create(
            action.name,
            action.parent,
            action.folder,
            action.purpose,
            action.analyze,
          );
        else if (action.op === "project.clone")
          result = await projects.clone(
            action.name,
            action.url,
            action.parent,
            action.folder,
          );
        else if (action.op === "project.cancel")
          result = projects.cancel(action.taskId);
        else if (action.op === "agent.discover")
          result = await gateway.discover();
        else if (action.op === "run.start")
          result = await gateway.start(
            action.moduleId,
            action.provider,
            action.kind,
          );
        else if (action.op === "run.cancel")
          result = gateway.cancel(action.runId);
        else if (action.op === "backup.create") {
          const dir = join(store.directory, "backups");
          mkdirSync(dir, { recursive: true, mode: 0o700 });
          if (readdirSync(dir).length >= 5)
            throw new DomainError(
              "Five backups already exist. Move or remove an old backup first.",
            );
          const path = join(dir, `kynetic-${Date.now()}.sqlite`);
          await backup(store.db, path);
          chmodSync(path, 0o600);
          result = {
            path,
            note: "Contains private local source copies. Keep outside Git. Restore only with the app stopped.",
          };
        } else {
          if (action.op === "project.remove")
            gateway.cancelProject(action.projectId);
          result = await service.perform(action);
        }
        send(res, 200, result);
        return;
      }
      if (url.pathname.startsWith("/api/")) {
        send(res, 404, { error: "Unknown operation." });
        return;
      }
      if (req.method !== "GET" && req.method !== "HEAD") {
        send(res, 405, { error: "Method not allowed." });
        return;
      }
      await options.handler?.(req, res);
      if (!options.handler) send(res, 200, { ok: true });
    } catch (error) {
      if (!res.headersSent)
        send(res, error instanceof DomainError ? error.status : 400, {
          error:
            error instanceof DomainError
              ? error.message
              : error instanceof z.ZodError
                ? "Input does not match the expected schema."
                : "Operation failed. Check input and retry; previous saved work is preserved.",
        });
      else res.end();
    }
  });
  server.requestTimeout = 15000;
  server.headersTimeout = 10000;
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(options.port ?? 0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("No local listener.");
  origin = `http://127.0.0.1:${address.port}`;
  if (options.lock)
    writeFileSync(
      lockFile,
      JSON.stringify({
        pid: process.pid,
        origin,
        key: bootstrap,
        browserAccess: !!options.browserAccess,
      }),
      { mode: 0o600 },
    );
  await gateway.dispatch();
  void projects.dispatch();
  return {
    origin,
    bootstrap,
    service,
    gateway,
    projects,
    server,
    async close() {
      await service.documents.stop();
      await service.resources.stop();
      await service.adaptive.stop();
      await service.conversations.stop();
      await projects.stop();
      await service.projectAnalysis.stop();
      await gateway.stop();
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      if (options.lock && existsSync(lockFile)) unlinkSync(lockFile);
    },
  };
}
