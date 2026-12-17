import test from "node:test";
import assert from "node:assert/strict";
import { evaluatePermissions, type ScopedMembership } from "../permissions";

test("evaluatePermissions: org-wide membership (campusId = null) grants access to any campus and org-wide", () => {
  const memberships: ScopedMembership[] = [
    { campusId: null, permissions: ["dashboard.view", "staff.invite"] },
  ];

  assert.equal(evaluatePermissions(memberships, "staff.invite", null), true);
  assert.equal(evaluatePermissions(memberships, "staff.invite", "cmp-sp"), true);
  assert.equal(evaluatePermissions(memberships, "finance.read", "cmp-sp"), false);
});

test("evaluatePermissions: campus-scoped membership grants access only to that campus", () => {
  const memberships: ScopedMembership[] = [
    { campusId: "cmp-sp", permissions: ["students.read", "attendance.write"] },
  ];

  assert.equal(evaluatePermissions(memberships, "students.read", "cmp-sp"), true);
  assert.equal(evaluatePermissions(memberships, "students.read", "cmp-other"), false);
  assert.equal(evaluatePermissions(memberships, "students.read", null), false);
});

test("evaluatePermissions: multiple memberships combine permissions per campus", () => {
  const memberships: ScopedMembership[] = [
    { campusId: "cmp-1", permissions: ["students.read"] },
    { campusId: "cmp-2", permissions: ["academic.read"] },
  ];

  assert.equal(evaluatePermissions(memberships, "students.read", "cmp-1"), true);
  assert.equal(evaluatePermissions(memberships, "academic.read", "cmp-1"), false);
  assert.equal(evaluatePermissions(memberships, "academic.read", "cmp-2"), true);
});

test("evaluatePermissions: empty memberships always deny", () => {
  assert.equal(evaluatePermissions([], "dashboard.view", null), false);
  assert.equal(evaluatePermissions([], "dashboard.view", "cmp-1"), false);
});
