#!/usr/bin/env node
const fs = require("fs").promises;
const path = require("path");

const OUT = path.join(process.cwd(), "mods", "ipc", "out");
const IN = path.join(process.cwd(), "mods", "ipc", "in");
const POLL_MS = Number(process.env.IPC_POLL_MS || 50);
const MAX_INFLIGHT = Number(process.env.IPC_MAX_INFLIGHT || 64);

async function ensureDirs() {
  await fs.mkdir(OUT, { recursive: true });
  await fs.mkdir(IN, { recursive: true });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function atomicWrite(dir, baseName, obj) {
  const tmp = path.join(dir, baseName + ".tmp");
  const dest = path.join(dir, baseName + ".json");
  const s = JSON.stringify(obj);
  await fs.writeFile(tmp, s, "utf8");
  await fs.rename(tmp, dest);
}

const inFlight = new Set();
const processed = new Set();

async function processOne(fileName) {
  const full = path.join(OUT, fileName);
  let txt;
  try {
    txt = await fs.readFile(full, "utf8");
  } catch (e) {
    return;
  }
  let cmd;
  try {
    cmd = JSON.parse(txt);
  } catch (e) {
    await fs.unlink(full).catch(()=>{});
    return;
  }
  if (!cmd || !cmd.id) {
    await fs.unlink(full).catch(()=>{});
    return;
  }
  if (processed.has(cmd.id)) {
    await fs.unlink(full).catch(()=>{});
    return;
  }
  if (inFlight.size >= MAX_INFLIGHT) {
    return;
  }
  inFlight.add(cmd.id);
  try {
    let ok = true, result = null, error = undefined;
    try {
      switch (cmd.type) {
        case "calc_path":
          const f = cmd.payload && cmd.payload.from || [0,0];
          const t = cmd.payload && cmd.payload.to || [0,0];
          result = { points: [f, t] };
          break;
        case "echo":
          result = { echo: cmd.payload };
          break;
        default:
          throw new Error("Unknown cmd.type=" + cmd.type);
      }
    } catch (e) {
      ok = false;
      error = String(e && e.message || e);
    }
    const resp = { id: cmd.id, ok, result, error };
    await atomicWrite(IN, "resp-" + cmd.id, resp);
    processed.add(cmd.id);
    await fs.unlink(full).catch(()=>{});
  } finally {
    inFlight.delete(cmd.id);
    if (processed.size > 10000) {
      let i=0;
      for (const k of processed) {
        processed.delete(k);
        if (++i >= 5000) break;
      }
    }
  }
}

async function main() {
  await ensureDirs();
  for (;;) {
    try {
      const files = await fs.readdir(OUT);
      for (const f of files) {
        if (f.startsWith("cmd-") && f.endsWith(".json")) {
          await processOne(f);
        }
      }
    } catch (e) {
      console.error("loop error:", e && e.message || e);
    }
    await sleep(POLL_MS);
  }
}

main().catch(err => { console.error(err); process.exit(1); });
