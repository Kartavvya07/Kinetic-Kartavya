import { dataDirectory } from "../src/server/db";
import { restoreDatabase } from "../src/server/restore";
const source = process.argv[2];
if (!source)
  throw new Error("Usage: pnpm backup:restore /absolute/path/to/backup.sqlite");
await restoreDatabase(dataDirectory(), source);
console.log(
  "Backup validated and restored. Previous database retained in the data directory.",
);
