import "fake-indexeddb/auto";
import { expect, test } from "vitest";
import { clearLesson, loadLesson, saveLesson } from "./db";
import { changePage } from "./lesson";

test("the sample/live origin of a draft survives saving, loading and a page change", async () => {
  await saveLesson({ page: "a b", items: [], published: false, origin: "live" });
  const l = await loadLesson(); expect(l?.origin).toBe("live");
  expect(changePage(l!, "a b c").origin).toBe("live"); await clearLesson();
});
