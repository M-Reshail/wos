#!/usr/bin/env node
/**
 * Securely promote the initial system owner account to Admin by In-game User ID.
 * Refuses to run if an Admin already exists in public.users.
 *
 * Usage:
 *   node scripts/bootstrap-admin.mjs --in-game-id 433454545
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const rawValue = trimmed.slice(eqIndex + 1).trim();
    const value = rawValue.replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(path.resolve(process.cwd(), ".env.local"));
loadEnvFile(path.resolve(process.cwd(), ".env"));

const args = process.argv.slice(2);
const idFlagIndex = args.findIndex((arg) => arg === "--in-game-id" || arg === "--id");
const inGameId = idFlagIndex >= 0 ? args[idFlagIndex + 1] : args[0];

if (!inGameId || !/^[A-Za-z0-9_-]{3,32}$/.test(inGameId.trim())) {
  console.error("Usage: node scripts/bootstrap-admin.mjs --in-game-id <in-game-id>");
  process.exit(1);
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment / .env.local"
  );
  process.exit(1);
}

const adminClient = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data, error } = await adminClient.rpc("bootstrap_initial_admin", {
  p_in_game_id: inGameId.trim(),
});

if (error) {
  console.error("Bootstrap failed:", error.message);
  process.exit(1);
}

console.log(`Initial Admin successfully assigned to In-game ID ${inGameId.trim()} (user_id: ${data}).`);
