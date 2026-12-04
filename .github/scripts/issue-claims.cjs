// Read the discussion in chronological order so concurrent comments and retries
// produce the same owner, including when GitHub coalesces pending jobs.
function resolveClaim(issue, comments) {
  const selfClaimed = /^### 认领意向\s*\n- \[x\] 我来做[。.]?\s*$/im.test(issue.body || "");
  let owner = selfClaimed ? issue.user.login : null;
  const released = new Set();
  for (const comment of comments) {
    if (comment.user?.type !== "User") continue;
    const login = comment.user.login;
    const command = (comment.body || "").trim();
    if (command === "我来做" && !owner) owner = login;
    if (command === "交还任务" && owner === login) {
      released.add(login);
      owner = null;
    }
  }
  return { owner, released };
}

async function syncClaim(github, context) {
  const issueNumber = context.payload.issue.number;
  const params = { ...context.repo, issue_number: issueNumber };
  const api = github.rest.issues;
  const { data: issue } = await api.get(params);
  if (issue.pull_request || issue.state !== "open") return;
  const comments = await github.paginate(api.listComments, { ...params, per_page: 100 });
  const { owner, released } = resolveClaim(issue, comments);
  const assigned = issue.assignees.map(user => user.login);
  const remove = assigned.filter(login => login !== owner && released.has(login));
  if (remove.length) await api.removeAssignees({ ...params, assignees: remove });
  const remaining = assigned.filter(login => !remove.includes(login));
  if (!remaining.length && owner) {
    const { data } = await api.addAssignees({ ...params, assignees: [owner] });
    if (!data.assignees.some(user => user.login === owner)) {
      throw new Error("GitHub 未登记负责人，请检查此 Issue 的认领记录。");
    }
  }

  const labels = new Set(issue.labels.map(label => label.name));
  if (labels.has("待验收")) return;
  const occupied = remaining.length > 0 || Boolean(owner);
  const next = occupied ? "进行中" : "待认领";
  const previous = occupied ? "待认领" : "进行中";
  if (!labels.has(next)) await api.addLabels({ ...params, labels: [next] });
  if (labels.has(previous)) await api.removeLabel({ ...params, name: previous });
}

module.exports = { resolveClaim, syncClaim };
