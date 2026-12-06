/**
 * Evaluates GitHub Check Runs against required check names using latest run per check.
 * @param {Array<{name: string, status: string, conclusion: string | null, id: number}>} checkRuns
 * @param {string[]} requiredNames
 */
export function evaluateCheckRuns(checkRuns, requiredNames) {
  const latestByName = new Map();
  for (const run of checkRuns) {
    const prev = latestByName.get(run.name);
    if (!prev || run.id > prev.id) latestByName.set(run.name, run);
  }

  const missing = [];
  const pending = [];
  const failing = [];

  for (const name of requiredNames) {
    const run = latestByName.get(name);
    if (!run) {
      missing.push(name);
    } else if (run.status !== 'completed') {
      pending.push(name);
    } else if (run.conclusion !== 'success') {
      failing.push(`${name} (${run.conclusion ?? 'unknown'})`);
    }
  }

  if (failing.length > 0) return { state: 'failed', missing, pending, failing };
  if (missing.length > 0 || pending.length > 0) {
    return { state: 'pending', missing, pending, failing };
  }
  return { state: 'passed', missing, pending, failing };
}

/**
 * Checks whether a GitHub compare payload has actual file changes worth promoting.
 * @param {{ ahead_by?: number, files?: unknown[] }} compare
 */
export function hasPromotableDiff(compare) {
  return (compare.ahead_by ?? 0) > 0 && (compare.files?.length ?? 0) > 0;
}

async function gh(token, method, endpoint, body) {
  const res = await fetch(`https://api.github.com${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'belleza-ya-promoter',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`${method} ${endpoint} -> ${res.status}: ${text}`);
  }
  return text ? JSON.parse(text) : null;
}

async function waitForChecks(token, repo, sha, requiredNames, maxAttempts = 18, delayMs = 10_000) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const res = await gh(token, 'GET', `/repos/${repo}/commits/${sha}/check-runs?per_page=100`);
    const result = evaluateCheckRuns(res.check_runs ?? [], requiredNames);
    if (result.state === 'passed') return;
    if (result.state === 'failed') {
      throw new Error(`Required checks failed on ${sha}: ${result.failing.join(', ')}`);
    }
    if (attempt < maxAttempts) {
      console.log(`Waiting for checks (${attempt}/${maxAttempts})... missing=[${result.missing.join(', ')}] pending=[${result.pending.join(', ')}]`);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw new Error(`Timed out waiting for checks on ${sha}: ${requiredNames.join(', ')}`);
}

async function runPromotion() {
  const repo = process.env.GITHUB_REPOSITORY;
  const head = process.env.HEAD_BRANCH;
  const base = process.env.BASE_BRANCH;
  const botToken = process.env.GITHUB_TOKEN;
  const adminToken = process.env.PR_AUTOMATION_TOKEN;
  const autoMerge = process.env.AUTO_MERGE !== 'false';
  const requiredNames = (process.env.REQUIRED_CHECKS ?? '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  if (!repo || !head || !base || !botToken) {
    throw new Error('GITHUB_REPOSITORY, HEAD_BRANCH, BASE_BRANCH, and GITHUB_TOKEN are required');
  }

  const [owner] = repo.split('/');
  const compare = await gh(botToken, 'GET', `/repos/${repo}/compare/${base}...${head}`);
  if (!hasPromotableDiff(compare)) {
    console.log(`No promotable changes from ${head} to ${base} (ahead_by=${compare.ahead_by ?? 0}).`);
    return;
  }

  const headRef = await gh(botToken, 'GET', `/repos/${repo}/git/ref/heads/${head}`);
  const headSha = headRef.object.sha;
  if (requiredNames.length > 0) {
    await waitForChecks(botToken, repo, headSha, requiredNames);
  }

  const existing = await gh(botToken, 'GET', `/repos/${repo}/pulls?state=open&head=${owner}:${head}&base=${base}`);
  let pr = existing[0];
  if (!pr) {
    pr = await gh(botToken, 'POST', `/repos/${repo}/pulls`, {
      title: `chore(release): promote ${head} -> ${base}`,
      head,
      base,
      body: `Promoción automatizada \`${head}\` ➔ \`${base}\` tras validar checks: ${requiredNames.join(', ')}.\n\nCommit origen: \`${headSha}\``,
    });
    console.log(`Opened PR #${pr.number}: ${pr.html_url}`);
  } else {
    console.log(`Reusing open PR #${pr.number}: ${pr.html_url}`);
  }

  if (!autoMerge) {
    console.log(`AUTO_MERGE=false; PR #${pr.number} left open for manual approval.`);
    return;
  }
  if (!adminToken) {
    throw new Error('Secret PR_AUTOMATION_TOKEN is required to approve and merge protected branches');
  }

  try {
    await gh(adminToken, 'POST', `/repos/${repo}/pulls/${pr.number}/reviews`, {
      event: 'APPROVE',
      body: `Aprobación automática de promoción \`${head}\` ➔ \`${base}\` con checks en verde.`,
    });
  } catch (err) {
    console.log(`Review notice on PR #${pr.number}: ${err.message}`);
  }

  const merged = await gh(adminToken, 'PUT', `/repos/${repo}/pulls/${pr.number}/merge`, {
    merge_method: 'merge',
    commit_title: `chore(release): promote ${head} -> ${base} (#${pr.number})`,
  });
  console.log(`Merged PR #${pr.number} into ${base}: ${merged.sha}`);
}

const isCli = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));
if (isCli) {
  await runPromotion();
}
