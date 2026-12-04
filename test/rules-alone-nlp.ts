import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import artisan, {
  type Dictionary,
  type LexicalProps,
  type ParsedToken,
} from "@textoic/artisan";

const dictionary: Dictionary = new Map(
  JSON.parse(
    await readFile(
      fileURLToPath(import.meta.resolve("@textoic/artisan/dictionary.json")),
      "utf8",
    ),
  ) as [string, LexicalProps][],
);

export default (text: string): ParsedToken[][] => artisan(text, { dictionary });
