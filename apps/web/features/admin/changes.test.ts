import { expect, test } from "vitest";
import { changedFields } from "./changes";

test("hanya kolom yang berubah yang ditampilkan", () => {
  expect(changedFields({ title: "A", fields: ["data"], updated_at: "1" }, { title: "B", fields: ["data"], updated_at: "2" }))
    .toEqual([{ field: "title", from: "A", to: "B" }]);
});

test("data baru tidak menampilkan kolom kosong", () => {
  expect(changedFields(null, { title: "A", summary: null })).toEqual([{ field: "title", from: "kosong", to: "A" }]);
});
