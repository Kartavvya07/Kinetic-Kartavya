import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { Store } from "../server/db";
import { LearningService } from "../modules/service";
import { DomainError } from "../server/files";
const grantId = process.argv[process.argv.indexOf("--grant") + 1];
if (
  !process.argv.includes("--grant") ||
  !z.string().uuid().safeParse(grantId).success
) {
  process.stderr.write("Kynetic MCP needs --grant <ID> from Settings.\n");
  process.exit(1);
}
const store = new Store(),
  service = new LearningService(store);
const server = new McpServer({ name: "kynetic", version: "0.1.0" });
const readTools = [
  "get_learning_context",
  "get_module_resources",
  "get_skill_evidence",
  "get_job_preparation_context",
] as const;
async function call(name: string, args: Parameters<LearningService["mcp"]>[2]) {
  try {
    const result = await service.mcp(grantId, name, args);
    const output = JSON.stringify(result);
    if (Buffer.byteLength(output) > 64000)
      throw new DomainError(
        "Result exceeds MCP limit. View history in Kynetic.",
      );
    return { content: [{ type: "text" as const, text: output }] };
  } catch (error) {
    return {
      isError: true,
      content: [
        {
          type: "text" as const,
          text:
            error instanceof DomainError
              ? error.message
              : "Kynetic could not process this request.",
        },
      ],
    };
  }
}
for (const name of readTools)
  server.registerTool(
    name,
    {
      description:
        "Read only the module scope explicitly granted in Kynetic. No answer keys or raw source.",
      inputSchema: {},
    },
    () => call(name, {}),
  );
for (const name of ["submit_module_context", "submit_learning_evidence"])
  server.registerTool(
    name,
    {
      description:
        "Store a pending report for human review. Cannot grade, expand access, or adopt plans.",
      inputSchema: {
        key: z.string().uuid(),
        report: z.string().trim().min(1).max(10000),
        assistance: z.enum(["none", "notes", "ai", "unknown"]),
      },
    },
    (args) => call(name, args),
  );
server.registerTool(
  "get_processing_status",
  {
    description: "Read a submission owned by this grant.",
    inputSchema: { submissionId: z.string().uuid() },
  },
  (args) => call("get_processing_status", args),
);
void server.connect(new StdioServerTransport()).catch(() => {
  process.stderr.write("MCP transport failed.\n");
  process.exit(1);
});
process.on("SIGTERM", () => {
  store.close();
  process.exit(0);
});
