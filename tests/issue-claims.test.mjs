import test from "node:test";
import assert from "node:assert/strict";
import claims from "../.github/scripts/issue-claims.cjs";

const issue = { user: { login: "author" }, body: "" };
const say = (login, body) => ({ user: { type: "User", login }, body });

test("The author can claim a new issue using the optional checkbox", () => {
  for (const [tick, expected] of [["x", "author"], [" ", null]]) {
    const body = "### 认领意向\n\n- [" + tick + "] 我来做\n";
    assert.equal(claims.resolveClaim({ ...issue, body }, []).owner, expected);
  }
});

test("The first available claim wins; only its author can return it", () => {
  const comments = [say("a", "我来做"), say("b", "我来做"), say("b", "交还任务")];
  assert.equal(claims.resolveClaim(issue, comments).owner, "a");
  comments.push(say("a", "交还任务"));
  assert.equal(claims.resolveClaim(issue, comments).owner, null);
  comments.push(say("b", "我来做"));
  assert.equal(claims.resolveClaim(issue, comments).owner, "b");
});

test("A retry assigns once and preserves unrelated labels and an existing reviewer", async () => {
  const current = { ...issue, state: "open", assignees: [], labels: [{name:"待认领"}, {name:"bug"}] };
  const api = {
    get: async () => ({ data: current }), listComments() {},
    addAssignees: async ({ assignees }) => {
      current.assignees.push(...assignees.map(login => ({ login })));
      return { data: current };
    },
    addLabels: async ({ labels }) => current.labels.push(...labels.map(name => ({name}))),
    removeLabel: async ({ name }) => { current.labels = current.labels.filter(l => l.name !== name); }
  };
  const github = {rest: {issues: api}, paginate: async () => [say("a","我来做")]};
  const context = {repo:{owner:"owner",repo:"repo"},payload:{issue:{number:1}}};
  for (let i=0;i<2;i++) await claims.syncClaim(github,context);
  assert.deepEqual(current.assignees,[{login:"a"}]);
  assert.deepEqual(current.labels,[{name:"bug"},{name:"进行中"}]);
  current.assignees = [{login:"other"}];
  current.labels = [{name:"待验收"}];
  await claims.syncClaim(github,context);
  assert.deepEqual(current.assignees,[{login:"other"}]);
  assert.deepEqual(current.labels,[{name:"待验收"}]);
});
