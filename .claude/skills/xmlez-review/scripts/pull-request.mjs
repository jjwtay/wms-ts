/**
 * Reads a pull request of xmlez and posts the answer of an automatic review. A GitHub Action
 * of xmlez turns the answer into the check `sign-off/wms-ts`.
 *
 *     node pull-request.mjs list                              what waits for our answer
 *     node pull-request.mjs show 44                           the whole pull request, and its commit
 *     node pull-request.mjs post 44 answer.md --commit <sha>  post the answer on that commit
 *
 * `post` takes `--dry-run`. It refuses when the pull request has another commit by now, when
 * we answered on this one already, and a sign-off for which not everything was checked.
 */
import { readFileSync } from "node:fs";
import process from "node:process";
import { parseArgs } from "node:util";

import { authorOf, DECLARATION, gh, numberFrom, OWNER, PROJECT, REPOSITORY } from "./github.mjs";
import { isOurs, NOTICE, quoted, read, readAll } from "./rest.mjs";

/** xmlez adds it when it asks for the sign-offs. */
const LABEL = "needs-sign-offs";
const VERDICT = /^\*\*(Sign off|Object|Could not check)\*\* on commit ([0-9a-f]{40})\./;
/** Anywhere in a text, since others can take it for the verdict. */
const BOLD_VERDICT = /\*\*(sign off|object|could not check)\b/i;
/** What a sign-off says yes to. */
const POINTS = [
  "The packages of this commit were built and installed",
  `All checks of ${PROJECT} pass with them`,
  "The effect on us is what we agreed to",
  "The conditions of our sign-off are met",
];

/** The verdict and the commit of an answer, if it has the form that xmlez reads. */
function verdictOf(body) {
  const [first, second, third] = body.split(/\r?\n/).filter((line) => line.trim() !== "");
  const line = second === NOTICE ? third : second;
  const [, verdict, commit] = VERDICT.exec(line ?? "") ?? [];
  return first === DECLARATION && verdict !== undefined ? { verdict, commit } : undefined;
}

function load(number) {
  const pull = read(`pulls/${number}`);
  return { pull, head: pull.head.sha, comments: readAll(`issues/${number}/comments`) };
}

/** Why there is nothing to answer, if so. */
function obstacleOf({ pull, head, comments }) {
  if (pull.state !== "open") {
    return "the pull request is not open";
  }
  // Its code runs in the review, so it has to be from somebody who can write to xmlez.
  if (pull.head.repo?.full_name !== `${OWNER}/${REPOSITORY}`) {
    return "the pull request is from another repository: do not run its code";
  }
  if (!pull.labels.some(({ name }) => name === LABEL)) {
    return `the pull request does not have the label ${LABEL}`;
  }
  const answers = comments.filter((comment) => isOurs(comment) && authorOf(comment) === PROJECT);
  if (answers.some(({ body }) => verdictOf(body)?.commit === head)) {
    return `${PROJECT} answered on this commit already`;
  }
  return undefined;
}

/** What a sign-off does not say yes to, if anything. */
function gapOf(answer) {
  const lines = answer.split(/\r?\n/);
  return POINTS.find((point) => {
    const found = lines.filter((line) => line.startsWith(`- ${point}: `));
    return found.length !== 1 || !/^yes(?=$|[.,;:](?: |$))/.test(found[0].slice(point.length + 4));
  });
}

function list() {
  for (const { number } of read("pulls?state=open&per_page=100")) {
    const loaded = load(number);
    if (obstacleOf(loaded) === undefined) {
      console.log(`#${number} ${loaded.pull.title}`);
    }
  }
}

function show(number) {
  const loaded = load(number);
  const { pull, head, comments } = loaded;
  const obstacle = obstacleOf(loaded);
  console.log(`######## #${number} ${pull.title}\ncommit: ${head}\nbase: ${pull.base.sha}`);
  console.log(`status: ${obstacle === undefined ? "waits for our answer" : `STOP, ${obstacle}`}`);
  console.log("\n---- Files");
  for (const { status, filename } of readAll(`pulls/${number}/files`)) {
    console.log(`> ${status} ${filename}`);
  }
  for (const item of [pull, ...comments]) {
    const author = isOurs(item)
      ? authorOf(item)
      : `${item.user.login}, who is NOT one of the projects`;
    console.log(`\n---- ${author}, ${item.created_at}\n${quoted(item.body)}`);
  }
}

function post(number, file, commit, isDryRun) {
  const answer = readFileSync(file, "utf8").trim();
  const [first, second, third] = answer.split(/\r?\n/).filter((line) => line.trim() !== "");
  const given = verdictOf(answer);
  const loaded = load(number);
  const gap = given?.verdict === "Sign off" ? gapOf(answer) : undefined;
  const obstacle =
    (first !== DECLARATION && `the first line has to be ${DECLARATION}`) ||
    (second !== NOTICE && `the second line has to be ${NOTICE}`) ||
    (given === undefined &&
      'the third line has to be "**Sign off** on commit <40 digits>.", or with Object or Could not check') ||
    // Without the stars that the line itself starts with.
    (BOLD_VERDICT.test(answer.slice(answer.indexOf(third) + 2)) &&
      "only the third line can have a verdict in bold") ||
    (given.commit !== commit && "the answer names another commit than --commit") ||
    (gap !== undefined && `a sign-off needs the line "- ${gap}: yes"`) ||
    (loaded.head !== commit && `the pull request has another commit now: ${loaded.head}`) ||
    obstacleOf(loaded);
  if (obstacle) {
    console.error(`Not posted: ${obstacle}`);
    process.exit(1);
  }
  if (isDryRun) {
    console.log(`Would post ${file} on #${number}`);
    return;
  }
  const path = `repos/${OWNER}/${REPOSITORY}/issues/${number}/comments`;
  console.log(JSON.parse(gh("api", "-X", "POST", path, "-f", `body=${answer}`)).html_url);
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { commit: { type: "string" }, "dry-run": { type: "boolean", default: false } },
});
const [command, pullNumber, file] = positionals;
if (command === "list") {
  list();
} else if (command === "show") {
  show(numberFrom(pullNumber));
} else if (command === "post" && file !== undefined && values.commit !== undefined) {
  post(numberFrom(pullNumber), file, values.commit, values["dry-run"]);
} else {
  throw new Error(
    "Usage: pull-request.mjs list | show <number> | post <number> <file> --commit <sha>",
  );
}
