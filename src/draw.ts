export type Pair = [string, string];

export function draw(
  people: readonly string[],
  couples: readonly Pair[],
): Pair[] | null {
  const available = new Set(people);
  const assignments: Pair[] = [];
  if (available.size !== people.length || people.length < 2) return null;

  function assign(index: number): boolean {
    const giver = people[index];
    if (giver === undefined) return true;
    const candidates = [...available].filter(
      (recipient) =>
        recipient !== giver &&
        !couples.some(
          (pair) => pair.includes(giver) && pair.includes(recipient),
        ),
    );
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const first = candidates[i]!;
      candidates[i] = candidates[j]!;
      candidates[j] = first;
    }
    for (const recipient of candidates) {
      assignments.push([giver, recipient]);
      available.delete(recipient);
      if (assign(index + 1)) return true;
      available.add(recipient);
      assignments.pop();
    }
    return false;
  }

  return assign(0) ? assignments : null;
}
