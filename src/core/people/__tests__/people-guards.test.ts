import test from "node:test";
import assert from "node:assert/strict";
import {
  hashInviteToken,
  hasRemainingActiveFounder,
  isInviteExpired,
} from "../staff-guards";

test("hasRemainingActiveFounder: blocks removing/suspending the sole active founder", () => {
  assert.equal(hasRemainingActiveFounder(["founder-1"], "founder-1"), false);
  assert.equal(hasRemainingActiveFounder([], "founder-1"), false);
});

test("hasRemainingActiveFounder: allows modifying a founder when another active founder exists", () => {
  assert.equal(hasRemainingActiveFounder(["founder-1", "founder-2"], "founder-1"), true);
});

test("hasRemainingActiveFounder: allows modifying a non-founder user", () => {
  assert.equal(hasRemainingActiveFounder(["founder-1"], "staff-2"), true);
});

test("isInviteExpired: rejects expired or already-accepted tokens", () => {
  const now = new Date("2026-12-17T00:00:00Z");
  const future = new Date("2026-12-19T00:00:00Z");
  const past = new Date("2026-12-16T23:59:59Z");

  assert.equal(isInviteExpired(future, null, now), false);
  assert.equal(isInviteExpired(past, null, now), true);
  assert.equal(isInviteExpired(now, null, now), true);
  assert.equal(isInviteExpired(future, new Date("2026-12-16T12:00:00Z"), now), true);
});

test("hashInviteToken: produces deterministic SHA-256 hex digest", () => {
  const a = hashInviteToken("sample-token");
  const b = hashInviteToken("sample-token");
  const c = hashInviteToken("other-token");

  assert.equal(a.length, 64);
  assert.equal(a, b);
  assert.notEqual(a, c);
});
