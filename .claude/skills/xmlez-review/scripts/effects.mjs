/** What a sign-off can change for the people who use us, and so needs the user first. */
import { PROJECT } from "./github.mjs";

const POINTS = [
  "API or types",
  "Values read from a file",
  "The XML we write",
  "Accepted files and errors",
  "Speed or size",
  "Dependencies or supported versions",
];

/** The verdict of an answer, on the line after the first ones. */
export const SIGN_OFF = /^\*\*Sign off\b/im;
export const RECOMMENDATION =
  /^\*\*Waits for the user\. Recommendation: (sign off with changes|sign off)\.\*\* This is not a sign-off\./;

const VALUE = /^(yes|no|not checked)(?=$|[.,;:](?: |$))/;

/** Why the points of an answer do not allow a sign-off without the user, if so. */
export function objectionOf(answer) {
  const lines = answer.split(/\r?\n/);
  for (const point of POINTS) {
    const found = lines.filter((line) => line.startsWith(`- ${point}: `));
    const value = VALUE.exec(found[0]?.slice(point.length + 4) ?? "");
    if (found.length !== 1 || value === null) {
      return {
        isIncomplete: true,
        reason: `the effect on ${PROJECT} needs one line "- ${point}: yes", "no" or "not checked"`,
      };
    }
  }
  const open = lines.filter((line) =>
    POINTS.some(
      (point) =>
        line.startsWith(`- ${point}: `) && VALUE.exec(line.slice(point.length + 4))?.[1] !== "no",
    ),
  );
  return open.length === 0
    ? undefined
    : {
        isIncomplete: false,
        reason: `the user has to agree first, because of "${open.join('", "')}"`,
      };
}
