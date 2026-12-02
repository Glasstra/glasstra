// Fails the release when the pushed git tag does not match packages/glasstra/package.json.
import { readFileSync } from "node:fs";

const { version } = JSON.parse(
  readFileSync(
    new URL("../packages/glasstra/package.json", import.meta.url),
    "utf8",
  ),
);
const tag = process.env.GITHUB_REF_NAME ?? process.argv[2];

if (tag !== `v${version}`) {
  console.error(
    `Tag "${tag}" does not match package version "v${version}". Bump the version, commit, and tag again.`,
  );
  process.exit(1);
}
console.log(`Tag ${tag} matches version ${version}.`);
