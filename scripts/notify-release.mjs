import { execFileSync } from "node:child_process";

const { GH_TOKEN: token, GITHUB_REPOSITORY: repository, RELEASE_TAG: tag, RELEASE_SHA: sha } = process.env;
if (!token || !repository || !tag || !sha) throw new Error("GH_TOKEN, GITHUB_REPOSITORY, RELEASE_TAG and RELEASE_SHA are required");

const apiRoot = process.env.GITHUB_API_URL || "https://api.github.com";
const api = `${apiRoot}/repos/${repository}`;
const headers = { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28" };
async function request(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { ...headers, ...options.headers } });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${url}`);
  return response;
}
async function* pages(url) {
  while (url) {
    const response = await request(url);
    yield await response.json();
    url = response.headers.get("link")?.match(/<([^>]+)>; rel="next"/)?.[1] || null;
  }
}
async function graphql(query, variables) {
  const result = await (await request(`${apiRoot}/graphql`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }),
  })).json();
  if (result.errors) throw new Error(JSON.stringify(result.errors));
  return result.data;
}
function git(...args) {
  return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
}

const release = await (await request(`${api}/releases/tags/${encodeURIComponent(tag)}`)).json();
if (release.draft) throw new Error(`${tag} is a draft release`);
let previous = null;
for await (const releases of pages(`${api}/releases?per_page=100`)) {
  for (const candidate of releases) {
    if (candidate.draft || candidate.tag_name === tag || candidate.published_at > release.published_at) continue;
    try {
      git("merge-base", "--is-ancestor", `refs/tags/${candidate.tag_name}`, sha);
      const distance = Number(git("rev-list", "--count", `refs/tags/${candidate.tag_name}..${sha}`));
      if (!previous || distance < previous.distance || (distance === previous.distance && candidate.published_at > previous.published_at)) {
        previous = { ...candidate, distance };
      }
    } catch {
      // Releases on another history, or tags not present in this checkout, are not a base.
    }
  }
}
if (!previous) throw new Error(`No previous published release found in the history of ${tag}`);
console.log(`Notifying changes from ${previous.tag_name} to ${tag}`);

const commits = git("rev-list", `refs/tags/${previous.tag_name}..${sha}`).split("\n").filter(Boolean);
const recipients = new Set();
const closing = /aria-label="This (?:commit|pull request) closes issue #(\d+)\."/g;
function addClosing(html) {
  for (const match of (html || "").matchAll(closing)) recipients.add(Number(match[1]));
}
const [owner, name] = repository.split("/");
for (const commit of commits) {
  let cursor = null;
  do {
    const data = await graphql(`query($owner: String!, $name: String!, $sha: GitObjectID!, $cursor: String) {
      repository(owner: $owner, name: $name) { object(oid: $sha) { ... on Commit {
        messageHeadlineHTML messageBodyHTML
        associatedPullRequests(first: 100, after: $cursor) { pageInfo { hasNextPage endCursor } nodes { number bodyHTML labels(first: 100) { nodes { name } pageInfo { hasNextPage } } } }
      } } }
    }`, { owner, name, sha: commit, cursor });
    const object = data.repository?.object;
    if (!object) throw new Error(`Could not read commit ${commit}`);
    addClosing(object.messageHeadlineHTML);
    addClosing(object.messageBodyHTML);
    for (const pr of object.associatedPullRequests.nodes) {
      addClosing(pr.bodyHTML);
      if (pr.labels.pageInfo.hasNextPage) throw new Error(`Too many labels on #${pr.number}`);
      if (pr.labels.nodes.some((label) => label.name === "dependencies")) continue;
      recipients.add(pr.number);
      let timelineCursor = null;
      const links = new Map();
      do {
        const timeline = (await graphql(`query($owner: String!, $name: String!, $number: Int!, $cursor: String) {
          repository(owner: $owner, name: $name) { pullRequest(number: $number) {
            timelineItems(itemTypes: [CONNECTED_EVENT, DISCONNECTED_EVENT], first: 100, after: $cursor) {
              pageInfo { hasNextPage endCursor } nodes {
                __typename
                ... on ConnectedEvent { isCrossRepository subject { ... on Issue { number } } }
                ... on DisconnectedEvent { isCrossRepository subject { ... on Issue { number } } }
              }
            }
          } }
        }`, { owner, name, number: pr.number, cursor: timelineCursor })).repository.pullRequest.timelineItems;
        for (const event of timeline.nodes) {
          if (!event.isCrossRepository && event.subject?.number) links.set(event.subject.number, event.__typename === "ConnectedEvent");
        }
        timelineCursor = timeline.pageInfo.hasNextPage ? timeline.pageInfo.endCursor : null;
      } while (timelineCursor);
      for (const [number, connected] of links) if (connected) recipients.add(number);
    }
    cursor = object.associatedPullRequests.pageInfo.hasNextPage ? object.associatedPullRequests.pageInfo.endCursor : null;
  } while (cursor);
}

const label = release.prerelease ? "released on @dev" : "released";
const body = `Release [${release.name || tag}](${release.html_url}) addresses this.`;
for (const number of recipients) {
  const issue = await (await request(`${api}/issues/${number}`)).json();
  let notified = false;
  for await (const comments of pages(`${api}/issues/${number}/comments?per_page=100`)) {
    if (comments.some((comment) => comment.user?.login === "github-actions[bot]" && comment.body?.includes(`](${release.html_url})`))) notified = true;
  }
  if (!notified) {
    await request(`${api}/issues/${number}/comments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body }) });
    console.log(`Notified #${number} about ${tag}`);
  }
  if (!issue.labels.some((entry) => entry.name === label)) {
    await request(`${api}/issues/${number}/labels`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ labels: [label] }) });
  }
}
