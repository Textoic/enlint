import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Example } from "../scripts/entry-verify.js";

export const wordExamples = JSON.parse(
  await readFile(
    fileURLToPath(new URL("../examples/word-examples.json", import.meta.url)),
    "utf8",
  ),
) as Record<string, Example[]>;
