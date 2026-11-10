import https from "node:https";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { load } from "cheerio";
import { DomainError, digest } from "./files";
export function publicAddress(address: string) {
  if (isIP(address) === 4) {
    const [a, b] = address.split(".").map(Number);
    return !(
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || b === 0 || b === 2 || b === 88)) ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 198 && (b === 18 || b === 19 || b === 51)) ||
      (a === 203 && b === 0)
    );
  }
  // Only global unicast IPv6; reject mapped/private/special ranges.
  return (
    isIP(address) === 6 &&
    /^[23][0-9a-f]{3}:/i.test(address) &&
    !/^2001:db8:/i.test(address) &&
    !/^2002:/i.test(address) &&
    !(
      address.toLowerCase().startsWith("2001:") &&
      parseInt(address.split(":")[1] || "0", 16) < 512
    ) &&
    !/^3fff:/i.test(address)
  );
}
async function boundedLookup(hostname: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      lookup(hostname, { all: true }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new DomainError("DNS lookup timed out. Retry the resource."),
            ),
          5000,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
export async function publicPage(
  raw: string,
  redirects = 0,
): Promise<{ url: string; html: string }> {
  const url = new URL(raw);
  url.hash = "";
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    (url.port && url.port !== "443") ||
    url.hostname.length > 253
  )
    throw new DomainError(
      "Use a public HTTPS URL without credentials or a custom port.",
    );
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(hostname)
    ? [{ address: hostname, family: isIP(hostname) }]
    : await boundedLookup(hostname);
  if (!addresses.length || addresses.some((a) => !publicAddress(a.address)))
    throw new DomainError(
      "Private/local and special network destinations are blocked.",
    );
  const chosen = addresses[0];
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        family: chosen.family,
        lookup: (_host, _options, cb) =>
          cb(null, chosen.address, chosen.family),
        headers: {
          "user-agent": "Kynetic/0.1 (explicit learning resource retrieval)",
          accept: "text/html,text/plain",
        },
        timeout: 12000,
      },
      (res) => {
        if (
          res.statusCode &&
          [301, 302, 303, 307, 308].includes(res.statusCode)
        ) {
          res.resume();
          if (redirects >= 3 || !res.headers.location) {
            reject(new DomainError("Resource redirect limit reached."));
            return;
          }
          void publicPage(
            new URL(res.headers.location, url).href,
            redirects + 1,
          ).then(resolve, reject);
          return;
        }
        if (
          res.statusCode !== 200 ||
          !/^(text\/html|text\/plain|application\/xhtml\+xml)/i.test(
            res.headers["content-type"] || "",
          )
        ) {
          res.resume();
          reject(
            new DomainError(
              "Resource unavailable or unsupported format. Use accessible HTML/text or paste a permitted excerpt.",
            ),
          );
          return;
        }
        if (
          res.headers["content-encoding"] &&
          res.headers["content-encoding"] !== "identity"
        ) {
          res.resume();
          reject(
            new DomainError(
              "Encoded response unsupported. Use another accessible source.",
            ),
          );
          return;
        }
        let size = 0;
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > 1_500_000) {
            res.destroy();
            reject(
              new DomainError(
                "Resource exceeds 1.5 MB. Choose a smaller section.",
              ),
            );
          } else chunks.push(chunk);
        });
        res.on("error", () =>
          reject(new DomainError("Resource retrieval interrupted. Retry.")),
        );
        res.on("end", () =>
          resolve({
            url: url.href,
            html: Buffer.concat(chunks).toString("utf8"),
          }),
        );
      },
    );
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", () =>
      reject(
        new DomainError(
          "Resource could not be retrieved. Check access and retry.",
        ),
      ),
    );
    // A socket timeout alone does not bound DNS/TLS/slow trickles.
    const deadline = setTimeout(
      () => req.destroy(new Error("deadline")),
      15000,
    );
    req.on("close", () => clearTimeout(deadline));
  });
}
export type Chunk = {
  id: string;
  heading: string;
  locator: string;
  text: string;
};
export function sectionChunks(html: string, url: string) {
  const $ = load(html);
  $("script,style,nav,header,footer,aside,form,iframe,noscript").remove();
  const title =
    $("title").first().text().trim().slice(0, 300) || new URL(url).hostname;
  const chunks: Chunk[] = [];
  let heading = "",
    locator = "",
    parts: string[] = [];
  const flush = () => {
    const text = parts.join("\n").trim();
    if (text && locator && chunks.length < 150)
      chunks.push({
        id: digest({ locator, text }).slice(0, 32),
        heading,
        locator,
        text: text.slice(0, 12000),
      });
    parts = [];
  };
  const root = $("main").first().length
    ? $("main").first()
    : $("article").first().length
      ? $("article").first()
      : $("body");
  root.find("h1,h2,h3,h4,p,pre,li").each((_i, el) => {
    const node = $(el);
    if (node.parents("pre,li").length) return;
    const text = node.text().replace(/\s+/g, " ").trim();
    if (!text) return;
    if (/^h[1-4]$/.test(el.tagName)) {
      flush();
      heading = text.slice(0, 300);
      const anchor = node.attr("id") || node.closest("[id]").attr("id");
      locator = anchor
        ? new URL(`#${encodeURIComponent(anchor)}`, url).href
        : "";
    } else if (parts.join("").length < 12000) parts.push(text);
  });
  flush();
  if (!chunks.length) {
    const text = root.text().replace(/\s+/g, " ").trim().slice(0, 12000);
    if (text)
      chunks.push({
        id: digest(text).slice(0, 32),
        heading: title,
        locator: url,
        text,
      });
  }
  return { title, chunks };
}
