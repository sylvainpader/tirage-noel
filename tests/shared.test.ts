import { test } from "node:test";
import assert from "node:assert/strict";
import { seal, reveal } from "../src/shared.ts";

test("un code ouvre uniquement son attribution, y compris sur un autre appareil", async () => {
  const { codes, tickets } = await seal([2, 0, 1]);
  assert.equal(new Set(codes).size, 3);
  assert.deepEqual(
    await Promise.all(tickets.map((ticket, i) => reveal(ticket, codes[i]!))),
    [2, 0, 1],
  );
  assert.equal(await reveal(tickets[0]!, codes[1]!), null);
  assert.equal(await reveal("invalide", codes[0]!), null);
});
