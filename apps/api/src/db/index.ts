import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.js";

const pool = new pg.Pool({
  connectionString: process.env["DATABASE_URL"] ?? "postgresql://devotional:devotional@localhost:5432/devotional",
});

export const db = drizzle(pool, { schema });
export type DB = typeof db;
