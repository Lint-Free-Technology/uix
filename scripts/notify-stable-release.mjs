const { GH_TOKEN: token, GITHUB_REPOSITORY: repository, RELEASE_TAG: tag } = process.env;

if (!token || !repository || !/^v\d+\.\d+\.\d+$/.test(tag || "")) {
  throw new Error("GH_TOKEN, GITHUB_REPOSITORY and a stable RELEASE_TAG are required");
}

const api = `${process.env.GITHUB_API_URL || "https://api.github.com"}/repos/${repository}`;
const headers = {
  Accept: "application/vnd.github+json",
  Authorization: `Bearer ${token}`,
  "X-GitHub-Api-Version": "2022-11-28",
};

async function request(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { ...headers, ...options.headers } });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${url}`);
  return response;
}

async function* pages(url) {
  while (url) {
    const response = await request(url);
    yield await response.json();
    const next = response.headers.get("link")?.match(/<([^>]+)>; rel="next"/);
    url = next ? next[1] : null;
  }
}

const release = await (await request(`${api}/releases/tags/${encodeURIComponent(tag)}`)).json();
if (release.prerelease || release.draft) throw new Error(`${tag} is not a published stable release`);

// Find recipients of this version's beta notifications, including closed issues and PRs.
const betaPrefix = `${release.html_url}-beta.`;
const recipients = new Set();
const alreadyNotified = new Set();
for await (const comments of pages(`${api}/issues/comments?per_page=100`)) {
  for (const comment of comments) {
    if (comment.user?.login !== "github-actions[bot]") continue;
    const number = Number(comment.issue_url.split("/").pop());
    if (comment.body?.includes(betaPrefix)) recipients.add(number);
    if (comment.body?.includes(`](${release.html_url})`)) alreadyNotified.add(number);
  }
}

const body = `Release [${release.name || tag}](${release.html_url}) addresses this.`;
for (const number of recipients) {
  const issue = await (await request(`${api}/issues/${number}`)).json();
  if (issue.labels.some((label) => label.name === "dependencies")) continue;
  if (!alreadyNotified.has(number)) {
    await request(`${api}/issues/${number}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body }),
    });
    console.log(`Notified #${number} about ${tag}`);
  }
  if (!issue.labels.some((label) => label.name === "released")) {
    await request(`${api}/issues/${number}/labels`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ labels: ["released"] }),
    });
  }
}
