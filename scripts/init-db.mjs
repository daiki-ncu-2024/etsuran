import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const projectRoot = process.cwd();

function loadEnvLocal() {
  const envPath = path.join(projectRoot, ".env.local");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;

    const key = line.slice(0, eqIndex).trim();
    const value = line.slice(eqIndex + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadEnvLocal();

const dbPathSetting = process.env.DB_PATH || "./data/etsuran.db";
const dbPath = path.resolve(projectRoot, dbPathSetting);
const sqlPath = path.join(projectRoot, "docs", "sql", "init.sql");

if (!fs.existsSync(sqlPath)) {
  console.error(`SQL file not found: ${sqlPath}`);
  process.exit(1);
}

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const sql = fs.readFileSync(sqlPath, "utf8");
const db = new Database(dbPath);

try {
  db.exec(sql);
  const accountCount = db.prepare("SELECT COUNT(*) AS count FROM accounts").get().count;
  const customerCount = db.prepare("SELECT COUNT(*) AS count FROM customers").get().count;
  console.log(`Initialized database: ${dbPath}`);
  console.log(`accounts: ${accountCount} rows, customers: ${customerCount} rows`);
} finally {
  db.close();
}
