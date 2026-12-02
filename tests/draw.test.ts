import { test } from "node:test";
import assert from "node:assert/strict";
import { pickIndex } from "../src/draw.ts";

test("le tirage couvre exactement les huit segments", () => {
  for (let index = 0; index < 8; index++) {
    assert.equal(pickIndex(8, (index + 0.5) / 8), index);
  }
  assert.equal(pickIndex(8, 0), 0);
  assert.equal(pickIndex(8, 0.99999), 7);
});
