/** What `automatic.mjs` needs to read and answer issues of xmlez with the GitHub CLI. */
import { execFileSync } from "node:child_process";

export const OWNER = "jjwtay";
export const REPOSITORY = "xmlez";
export const PROJECT = "wms-ts";
export const DECLARATION = `**Posted on behalf of ${PROJECT}.**`;
/** On the issues that wait for our answer. */
export const LABEL = `awaiting:${PROJECT}`;
/** On the issues where our answer waits for the user. */
export const REVIEW_LABEL = `needs-review:${PROJECT}`;

export function gh(...args) {
  return execFileSync("gh", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}

/** The project that a comment says it is from. Early ones of xmlez do not say it. */
export function authorOf({ body }) {
  return /^\s*\*\*Posted on behalf of ([\w-]+)\.?\*\*/.exec(body)?.[1] ?? "xmlez";
}

/** With the REST API, which also works in the cloud. */
export function addLabel(number, label) {
  const labels = `repos/${OWNER}/${REPOSITORY}/issues/${number}/labels`;
  gh("api", "-X", "POST", labels, "-f", `labels[]=${label}`);
}

export function removeLabel(number, label) {
  const labels = `repos/${OWNER}/${REPOSITORY}/issues/${number}/labels`;
  gh("api", "-X", "DELETE", `${labels}/${encodeURIComponent(label)}`);
}

/** An issue number from the command line. */
export function numberFrom(text) {
  if (!/^\d+$/.test(text ?? "")) {
    throw new Error(`expected an issue number, got "${text ?? ""}"`);
  }
  return Number(text);
}
