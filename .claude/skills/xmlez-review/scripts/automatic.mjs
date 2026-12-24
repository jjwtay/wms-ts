/**
 * Reads an issue of xmlez and posts the answer of an automatic review, which nobody
 * reads before it is posted. For runs in the cloud, where only the REST API works.
 *
 *     node automatic.mjs list                              the open issues with our label
 *     node automatic.mjs show 41                           the whole issue, and its version
 *     node automatic.mjs post 41 answer.md --version <v>   post, then remove our label
 *
 * `post` takes `--dry-run`. It refuses when the label is gone, when the text or a comment
 * of xmlez changed after `show`, when wms-ts answered after the label was added, or when
 * this version has an automatic answer already. It also refuses a sign-off that needs the
 * user: that is posted as a recommendation, and gets the label for the user instead.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import process from "node:process";
import { parseArgs } from "node:util";

import { objectionOf, RECOMMENDATION, SIGN_OFF } from "./effects.mjs";
import {
  addLabel,
  authorOf,
  DECLARATION,
  gh,
  LABEL,
  numberFrom,
  OWNER,
  PROJECT,
  removeLabel,
  REPOSITORY,
  REVIEW_LABEL,
} from "./github.mjs";
import { isOurs, NOTICE, quoted, read, readAll } from "./rest.mjs";

const VERDICT = /^\*\*(Sign off with changes|Sign off|Reject|Question)\b/;
/** Anywhere in a text, since others can take it for the verdict. */
const BOLD_VERDICT = /\*\*(sign off|reject)\b/i;
const ISSUES = `repos/${OWNER}/${REPOSITORY}/issues`;

/** When our label was last added. */
function askedAt(number) {
  return readAll(`issues/${number}/events`)
    .filter(({ event, label }) => event === "labeled" && label.name === LABEL)
    .map((event) => event.created_at)
    .toSorted()
    .at(-1);
}

/** Changes with the text and with the comments of xmlez, and not with what other projects answer. */
function versionOf(issue, comments) {
  const asked = comments.filter((comment) => isOurs(comment) && authorOf(comment) === "xmlez");
  const parts = [issue.title, issue.body, ...asked.map(({ id, body }) => [id, body])];
  return createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0, 16);
}

function markerOf(version) {
  return `<!-- automatic review of version ${version} -->`;
}

function load(number) {
  const issue = read(`issues/${number}`);
  const comments = readAll(`issues/${number}/comments`);
  return { issue, comments, asked: askedAt(number), version: versionOf(issue, comments) };
}

/** Why there is nothing to answer, if so. */
function obstacleOf({ issue, comments, asked, version }) {
  if (issue.state !== "open") {
    return "the issue is closed";
  }
  if (!issue.labels.some(({ name }) => name === LABEL)) {
    return `the issue does not have the label ${LABEL}`;
  }
  const answers = comments.filter((comment) => isOurs(comment) && authorOf(comment) === PROJECT);
  if (answers.some((answer) => answer.created_at >= (asked ?? ""))) {
    return "wms-ts answered after the label was added";
  }
  if (answers.some(({ body }) => body.includes(markerOf(version)))) {
    return "this version has an automatic answer already";
  }
  return undefined;
}

function list() {
  const issues = read(`issues?state=open&per_page=100&labels=${encodeURIComponent(LABEL)}`);
  for (const { number, title } of issues) {
    console.log(`#${number} ${title}`);
  }
}

function show(number) {
  const loaded = load(number);
  const { issue, comments, version } = loaded;
  const obstacle = obstacleOf(loaded);
  console.log(`######## #${number} ${issue.title}\nversion: ${version}`);
  console.log(`status: ${obstacle === undefined ? "waits for our answer" : `STOP, ${obstacle}`}`);
  for (const item of [issue, ...comments]) {
    const author = isOurs(item)
      ? authorOf(item)
      : `${item.user.login}, who is NOT one of the projects`;
    console.log(`\n---- ${author}, ${item.created_at}\n${quoted(item.body)}`);
  }
}

/** What is wrong with the verdict, if anything. */
function verdictObstacleOf(line, answer) {
  const isRecommendation = RECOMMENDATION.test(line);
  if (!VERDICT.test(line) && !isRecommendation) {
    return "the third line has to start with a verdict or Question in bold, or with a recommendation";
  }
  // Without the stars that the line itself starts with.
  if (BOLD_VERDICT.test(answer.slice(answer.indexOf(line) + 2))) {
    return "only the third line can have a verdict in bold";
  }
  const objection = isRecommendation || SIGN_OFF.test(line) ? objectionOf(answer) : undefined;
  return objection?.isIncomplete || !isRecommendation ? objection?.reason : undefined;
}

function post(number, file, version, isDryRun) {
  const answer = readFileSync(file, "utf8").trim();
  const [first, ...rest] = answer.split(/\r?\n/).filter((line) => line.trim() !== "");
  const loaded = load(number);
  const obstacle =
    (first !== DECLARATION && `the first line has to be ${DECLARATION}`) ||
    (rest[0] !== NOTICE && `the second line has to be ${NOTICE}`) ||
    verdictObstacleOf(rest[1] ?? "", answer) ||
    obstacleOf(loaded) ||
    (loaded.version !== version && `the issue changed: its version is ${loaded.version} now`);
  if (obstacle) {
    console.error(`Not posted: ${obstacle}`);
    process.exit(1);
  }
  const isRecommendation = RECOMMENDATION.test(rest[1]);
  if (isDryRun) {
    const added = isRecommendation ? `, add ${REVIEW_LABEL}` : "";
    console.log(`Would post ${file} on #${number}${added}, and remove ${LABEL}`);
    return;
  }
  const body = `body=${answer}\n\n${markerOf(version)}`;
  console.log(
    JSON.parse(gh("api", "-X", "POST", `${ISSUES}/${number}/comments`, "-f", body)).html_url,
  );
  if (isRecommendation) {
    addLabel(number, REVIEW_LABEL);
  } else if (loaded.issue.labels.some(({ name }) => name === REVIEW_LABEL)) {
    removeLabel(number, REVIEW_LABEL);
  }
  removeLabel(number, LABEL);
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { version: { type: "string" }, "dry-run": { type: "boolean", default: false } },
});
const [command, issueNumber, file] = positionals;
if (command === "list") {
  list();
} else if (command === "show") {
  show(numberFrom(issueNumber));
} else if (command === "post" && file !== undefined && values.version !== undefined) {
  post(numberFrom(issueNumber), file, values.version, values["dry-run"]);
} else {
  throw new Error("Usage: automatic.mjs list | show <issue> | post <issue> <file> --version <v>");
}
