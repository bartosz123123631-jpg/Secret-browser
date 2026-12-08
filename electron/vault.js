const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { app } = require("electron");

const MIN = 4;
const MAX = 200;

function file() {
  return path.join(app.getPath("userData"), "vault.json");
}

function read() {
  try {
    const data = JSON.parse(fs.readFileSync(file(), "utf8"));
    if (!data || data.v !== 1 || !data.salt || !data.hash) return null;
    return data;
  } catch {
    return null;
  }
}

function scrypt(password, salt) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (err, key) => (err ? reject(err) : resolve(key))
    );
  });
}

function clean(password) {
  const value = String(password || "").normalize("NFKC");
  if (value.length < MIN) return { error: "short" };
  if (value.length > MAX) return { error: "long" };
  return { value };
}

async function setup(password, confirm) {
  if (read()) return { ok: false, reason: "exists" };
  const a = clean(password);
  if (a.error) return { ok: false, reason: a.error };
  const b = clean(confirm);
  if (b.error) return { ok: false, reason: b.error };
  if (a.value !== b.value) return { ok: false, reason: "mismatch" };

  const salt = crypto.randomBytes(16);
  const hash = await scrypt(a.value, salt);
  const payload = {
    v: 1,
    salt: salt.toString("hex"),
    hash: hash.toString("hex"),
  };
  fs.mkdirSync(path.dirname(file()), { recursive: true });
  fs.writeFileSync(file(), JSON.stringify(payload), { mode: 0o600 });
  return { ok: true };
}

let fails = 0;
let cooldownUntil = 0;

async function unlock(password) {
  const now = Date.now();
  if (now < cooldownUntil) {
    return { ok: false, reason: "cooldown", retryIn: cooldownUntil - now };
  }
  const stored = read();
  if (!stored) return { ok: false, reason: "missing" };
  const parsed = clean(password);
  if (parsed.error === "long") return { ok: false, reason: "wrong", left: Math.max(0, 4 - fails) };
  if (parsed.error) return { ok: false, reason: "wrong", left: Math.max(0, 4 - fails) };

  const actual = await scrypt(parsed.value, Buffer.from(stored.salt, "hex"));
  const expected = Buffer.from(stored.hash, "hex");
  const same =
    actual.length === expected.length && crypto.timingSafeEqual(actual, expected);

  if (same) {
    fails = 0;
    cooldownUntil = 0;
    return { ok: true };
  }

  fails += 1;
  if (fails >= 4) {
    const wait = Math.min(30000, 1000 * 2 ** (fails - 4));
    cooldownUntil = Date.now() + wait;
    return { ok: false, reason: "cooldown", retryIn: wait };
  }
  return { ok: false, reason: "wrong", left: 4 - fails };
}

function configured() {
  return Boolean(read());
}

module.exports = { setup, unlock, configured };
