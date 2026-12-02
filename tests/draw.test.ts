import { test } from "node:test";
import assert from "node:assert/strict";
import { draw } from "../src/draw.ts";

test("chaque personne offre et reçoit un cadeau et les trois couples sont exclus dans les deux sens", () => {
  const people = ["A", "B", "C", "D", "E", "F", "G", "H"];
  const couples: [string, string][] = [
    ["A", "B"],
    ["C", "D"],
    ["E", "F"],
  ];
  for (let attempt = 0; attempt < 100; attempt++) {
    const result = draw(people, couples);
    assert.ok(result);
    assert.deepEqual(
      result.map(([giver]) => giver),
      people,
    );
    assert.deepEqual(result.map(([, recipient]) => recipient).sort(), people);
    for (const [giver, recipient] of result) {
      assert.notEqual(giver, recipient);
      assert.ok(
        !couples.some(
          (pair) => pair.includes(giver) && pair.includes(recipient),
        ),
      );
    }
  }
});

test("détecte un tirage impossible", () => {
  assert.equal(draw(["A", "B"], [["A", "B"]]), null);
});
