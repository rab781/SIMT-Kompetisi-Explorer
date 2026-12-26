import { expect, test } from "vitest";
import { slugFromInput } from "./slug-input";

test.each([
  ["https://portal.test/lomba/esai-2027?x=1#a", "esai-2027"],
  ["/lomba/esai-2027", "esai-2027"],
  ["esai-2027", "esai-2027"],
  ["https://portal.test/penyelenggara/1", "https://portal.test/penyelenggara/1"],
])("%s", (input, expected) => expect(slugFromInput(input)).toBe(expected));
