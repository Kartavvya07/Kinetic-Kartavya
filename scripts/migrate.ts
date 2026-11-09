import { Store } from "../src/server/db";
const store = new Store();
console.log("Applied reviewed SQLite schema version 1.");
store.close();
