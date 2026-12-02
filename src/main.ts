import { draw, type Pair } from "./draw.ts";
import { reveal, seal } from "./shared.ts";

const setup = document.querySelector<HTMLFormElement>("#setup")!;
const peopleInput = document.querySelector<HTMLTextAreaElement>("#people")!;
const couplesInput = document.querySelector<HTMLTextAreaElement>("#couples")!;
const canvas = document.querySelector<HTMLCanvasElement>("#wheel")!;
const context = canvas.getContext("2d")!;
const play = document.querySelector<HTMLElement>("#play")!;
const progress = document.querySelector<HTMLElement>("#progress")!;
const giver = document.querySelector<HTMLElement>("#giver")!;
const result = document.querySelector<HTMLElement>("#result")!;
const error = document.querySelector<HTMLElement>("#error")!;
const spin = document.querySelector<HTMLButtonElement>("#spin")!;
const next = document.querySelector<HTMLButtonElement>("#next")!;
const reset = document.querySelector<HTMLButtonElement>("#reset")!;
const summary = document.querySelector<HTMLDetailsElement>("#summary")!;
const assignments = document.querySelector<HTMLUListElement>("#assignments")!;

const fullTurn = Math.PI * 2;
const top = -Math.PI / 2;
const palette = [
  "#9e403f",
  "#215e4c",
  "#ba8745",
  "#24565b",
  "#773b59",
  "#357154",
];
const placeholder = Array<string>(8).fill("✦");
const preset = new URLSearchParams(location.hash.slice(1));
const storageKey = "roue-noel/v1:" + location.hash;
const names = (preset.get("p") ?? "").split(",").filter(Boolean);
const exclusions = (preset.get("c") ?? "").split(",").flatMap((entry) => {
  const match = /^(\d+)-(\d+)$/.exec(entry);
  if (!match) return [];
  const first = names[Number(match[1])];
  const second = names[Number(match[2])];
  return first && second ? [first + ", " + second] : [];
});
peopleInput.value = names.join("\n");
couplesInput.value = exclusions.join("\n");

type Round = {
  pairs: Pair[];
  couples: Pair[];
  index: number;
  revealed: boolean;
};
let round: Round | null = null;
type SharedDraw = { people: string[]; eligible: number[][]; tickets: string[] };
type Organizer = { link: string; people: string[]; codes: string[] };
const organizerKey = storageKey + ":messenger";
const join = document.querySelector<HTMLFormElement>("#join")!;
const share = document.querySelector<HTMLElement>("#share")!;
const member = document.querySelector<HTMLSelectElement>("#member")!;
const code = document.querySelector<HTMLInputElement>("#code")!;
const shareLink = document.querySelector<HTMLInputElement>("#share-link")!;
const codesList = document.querySelector<HTMLUListElement>("#codes")!;
const copyStatus = document.querySelector<HTMLElement>("#copy-status")!;
const sharedFragment = preset.get("tirage");
let personal: { pair: Pair; options: string[]; revealed: boolean } | null =
  null;

async function copy(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value);
    copyStatus.textContent = label;
  } catch {
    copyStatus.textContent =
      "Sélectionne le texte pour le copier manuellement.";
  }
}

function showOrganizer(organizer: Organizer) {
  setup.hidden = true;
  play.hidden = true;
  share.hidden = false;
  shareLink.value = organizer.link;
  codesList.replaceChildren();
  organizer.people.forEach((name, index) => {
    const code = organizer.codes[index]!;
    const row = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "secondary";
    button.textContent = "Copier le code de " + name;
    button.addEventListener(
      "click",
      () => void copy(code, "Code de " + name + " copié."),
    );
    row.append(name + " · " + code, button);
    codesList.append(row);
  });
  document.querySelector<HTMLButtonElement>("#copy-link")!.onclick = () =>
    void copy(organizer.link, "Lien commun copié.");
}

document.querySelector("#new-share")!.addEventListener("click", () => {
  if (
    !confirm(
      "Créer un nouveau tirage ? Le lien déjà envoyé restera utilisable.",
    )
  )
    return;
  try {
    localStorage.removeItem(organizerKey);
  } catch {
    /* Storage is optional. */
  }
  share.hidden = true;
  copyStatus.textContent = "";
  setup.hidden = false;
  peopleInput.focus();
});

function readShared(fragment: string): SharedDraw {
  const data = JSON.parse(
    new TextDecoder().decode(
      Uint8Array.from(atob(fragment), (value) => value.charCodeAt(0)),
    ),
  ) as SharedDraw;
  const { people, eligible, tickets } = data;
  if (
    !Array.isArray(people) ||
    people.length < 2 ||
    people.length > 12 ||
    !people.every((name) => typeof name === "string" && name.length > 0) ||
    new Set(people).size !== people.length ||
    !Array.isArray(tickets) ||
    tickets.length !== people.length ||
    !tickets.every(
      (ticket) => typeof ticket === "string" && /^[\w-]{39}$/.test(ticket),
    ) ||
    !Array.isArray(eligible) ||
    eligible.length !== people.length ||
    !eligible.every(
      (list, i) =>
        Array.isArray(list) &&
        list.length > 0 &&
        list.every(
          (j) => Number.isInteger(j) && j >= 0 && j < people.length && j !== i,
        ),
    )
  ) {
    throw new Error("Lien invalide");
  }
  return data;
}

function openShared(fragment: string) {
  setup.hidden = true;
  paint(placeholder);
  try {
    const data = readShared(fragment);
    join.hidden = false;
    data.people.forEach((name, index) =>
      member.add(new Option(name, String(index))),
    );
    join.addEventListener("submit", async (event) => {
      event.preventDefault();
      const submit = join.querySelector("button")!;
      if (submit.disabled || !member.value) return;
      submit.disabled = true;
      const index = Number(member.value);
      const recipient = await reveal(data.tickets[index]!, code.value.trim());
      submit.disabled = false;
      if (recipient === null || !data.eligible[index]?.includes(recipient)) {
        error.textContent = "Ce code ne correspond pas au prénom choisi.";
        return;
      }
      error.textContent = "";
      personal = {
        pair: [data.people[index]!, data.people[recipient]!],
        options: data.eligible[index].map((option) => data.people[option]!),
        revealed: false,
      };
      code.value = "";
      join.hidden = true;
      play.hidden = false;
      progress.textContent = "Ton tirage";
      giver.textContent = "À toi de jouer, " + personal.pair[0];
      result.textContent = "Fais tourner la roue pour découvrir ton résultat.";
      reset.hidden = true;
      next.hidden = true;
      summary.hidden = true;
      paint(personal.options);
      spin.focus();
    });
  } catch {
    error.textContent =
      "Ce lien de tirage est incomplet ou invalide. Demande à l’organisateur de le renvoyer.";
  }
}

function save() {
  try {
    if (round) localStorage.setItem(storageKey, JSON.stringify(round));
    else localStorage.removeItem(storageKey);
  } catch {
    // The draw remains usable when storage is disabled.
  }
}

function paint(labels: string[], rotation = 0) {
  const radius = canvas.width / 2;
  const step = fullTurn / labels.length;
  context.clearRect(0, 0, canvas.width, canvas.height);
  labels.forEach((name, index) => {
    const angle = top + rotation + step * index;
    context.beginPath();
    context.moveTo(radius, radius);
    context.arc(radius, radius, radius, angle - step / 2, angle + step / 2);
    context.closePath();
    context.fillStyle = palette[index % palette.length]!;
    context.fill();
    context.strokeStyle = "#f6d794";
    context.lineWidth = 2;
    context.stroke();
    context.save();
    context.translate(radius, radius);
    const flip = Math.cos(angle) < -0.02;
    context.rotate(angle + (flip ? Math.PI : 0));
    context.fillStyle = "#fff9e9";
    context.font = "bold 33px system-ui";
    context.textAlign = flip ? "left" : "right";
    context.textBaseline = "middle";
    context.fillText(name, (radius - 24) * (flip ? -1 : 1), 0, radius * 0.63);
    context.restore();
  });
}

function choices(current: Round): string[] {
  const [name] = current.pairs[current.index]!;
  const used = new Set(
    current.pairs.slice(0, current.index).map(([, recipient]) => recipient),
  );
  return current.pairs
    .map(([person]) => person)
    .filter(
      (person) =>
        person !== name &&
        !used.has(person) &&
        !current.couples.some(
          (pair) => pair.includes(name) && pair.includes(person),
        ),
    );
}

function showRound() {
  if (!round) {
    setup.hidden = false;
    play.hidden = true;
    paint(names.length >= 2 && names.length <= 12 ? names : placeholder);
    return;
  }
  setup.hidden = true;
  play.hidden = false;
  const [name, recipient] = round.pairs[round.index]!;
  const options = choices(round);
  const completed = round.revealed && round.index === round.pairs.length - 1;
  progress.textContent =
    "Participant " + (round.index + 1) + " / " + round.pairs.length;
  giver.textContent = "Au tour de " + name;
  result.textContent = round.revealed
    ? name + " offre un cadeau à " + recipient + " !"
    : "Fais tourner la roue pour découvrir ton résultat.";
  spin.hidden = round.revealed;
  spin.disabled = false;
  reset.disabled = false;
  next.hidden = !round.revealed || completed;
  summary.hidden = !completed;
  summary.open = false;
  assignments.replaceChildren();
  if (completed) {
    for (const [from, to] of round.pairs) {
      const row = document.createElement("li");
      row.textContent = from + " offre à " + to;
      assignments.append(row);
    }
  }
  paint(
    options,
    round.revealed
      ? (-fullTurn * options.indexOf(recipient)) / options.length
      : 0,
  );
}

setup.addEventListener("submit", async (event) => {
  event.preventDefault();
  error.textContent = "";
  const people = peopleInput.value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (
    people.length < 2 ||
    people.length > 12 ||
    people.length !== new Set(people).size
  ) {
    error.textContent = "Indique entre 2 et 12 prénoms distincts.";
    return;
  }
  const couples: Pair[] = [];
  for (const line of couplesInput.value
    .split("\n")
    .filter((line) => line.trim())) {
    const [first, second, ...extra] = line
      .split(",")
      .map((name) => name.trim());
    if (
      !first ||
      !second ||
      extra.length ||
      first === second ||
      !people.includes(first) ||
      !people.includes(second)
    ) {
      error.textContent =
        "Chaque couple doit contenir deux prénoms distincts de la liste, séparés par une virgule.";
      return;
    }
    couples.push([first, second]);
  }
  const pairs = draw(people, couples);
  if (!pairs) {
    error.textContent = "Ces exclusions rendent le tirage impossible.";
    return;
  }
  if (event.submitter?.id === "messenger") {
    const buttons = [...setup.querySelectorAll("button")];
    buttons.forEach((button) => {
      button.disabled = true;
    });
    try {
      const { tickets, codes } = await seal(
        pairs.map(([, recipient]) => people.indexOf(recipient)),
      );
      const eligible = people.map((name, index) =>
        people.flatMap((other, otherIndex) =>
          index !== otherIndex &&
          !couples.some((pair) => pair.includes(name) && pair.includes(other))
            ? [otherIndex]
            : [],
        ),
      );
      const data: SharedDraw = { people, eligible, tickets };
      const bytes = new TextEncoder().encode(JSON.stringify(data));
      const url = new URL(location.href);
      url.hash = new URLSearchParams({
        tirage: btoa(String.fromCharCode(...bytes)),
      }).toString();
      const organizer = { link: url.href, people, codes };
      try {
        localStorage.setItem(organizerKey, JSON.stringify(organizer));
      } catch {
        /* Storage is optional. */
      }
      showOrganizer(organizer);
      shareLink.focus();
    } catch {
      error.textContent =
        "Impossible de créer le lien. Ouvre le site avec son adresse HTTPS et réessaie.";
    } finally {
      buttons.forEach((button) => {
        button.disabled = false;
      });
    }
    return;
  }
  round = { pairs, couples, index: 0, revealed: false };
  save();
  showRound();
  spin.focus();
});

spin.addEventListener("click", () => {
  if (personal) {
    if (personal.revealed || spin.disabled) return;
    const ticket = personal;
    animateWheel(ticket.options, ticket.pair[1], () => {
      ticket.revealed = true;
      spin.hidden = true;
      result.textContent = "Tu offres un cadeau à " + ticket.pair[1] + " !";
    });
    return;
  }
  if (!round || round.revealed || spin.disabled) return;
  const current = round;
  const options = choices(current);
  const recipient = current.pairs[current.index]![1];
  animateWheel(options, recipient, () => {
    current.revealed = true;
    save();
    showRound();
    (next.hidden ? summary.querySelector("summary") : next)?.focus();
  });
});

function animateWheel(
  options: string[],
  recipient: string,
  finish: () => void,
) {
  const rotation = fullTurn * (5 - options.indexOf(recipient) / options.length);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    paint(options, rotation);
    finish();
    return;
  }
  spin.disabled = true;
  reset.disabled = true;
  result.textContent = "La roue tourne…";
  let started: number | undefined;
  function animate(now: number) {
    started ??= now;
    const fraction = Math.min(1, (now - started) / 3200);
    paint(options, rotation * (1 - (1 - fraction) ** 4));
    if (fraction < 1) requestAnimationFrame(animate);
    else finish();
  }
  requestAnimationFrame(animate);
}

next.addEventListener("click", () => {
  if (!round?.revealed || round.index >= round.pairs.length - 1) return;
  round.index++;
  round.revealed = false;
  save();
  showRound();
  spin.focus();
});

reset.addEventListener("click", () => {
  if (!confirm("Effacer ce tirage et revenir aux participants ?")) return;
  if (round) {
    peopleInput.value = round.pairs.map(([person]) => person).join("\n");
    couplesInput.value = round.couples
      .map((pair) => pair.join(", "))
      .join("\n");
  }
  round = null;
  save();
  showRound();
  peopleInput.focus();
});

try {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    round = JSON.parse(saved) as Round;
    if (!round?.pairs[round.index] || !Array.isArray(round.couples))
      round = null;
  }
} catch {
  round = null;
}
if (sharedFragment !== null) {
  openShared(sharedFragment);
} else {
  showRound();
  try {
    const savedOrganizer = localStorage.getItem(organizerKey);
    if (savedOrganizer) showOrganizer(JSON.parse(savedOrganizer) as Organizer);
  } catch {
    /* Storage is optional. */
  }
}

const audio = document.querySelector<HTMLAudioElement>("#carol")!;
const music = document.querySelector<HTMLButtonElement>("#music")!;
audio.volume = 0.35;

function updateMusicButton() {
  music.setAttribute("aria-pressed", String(!audio.paused));
  music.textContent = audio.paused
    ? "♫ Activer la musique"
    : "♫ Couper la musique";
}

audio.addEventListener("play", updateMusicButton);
audio.addEventListener("pause", updateMusicButton);
music.addEventListener("click", () => {
  if (audio.paused) void audio.play().catch(updateMusicButton);
  else audio.pause();
});
void audio.play().catch(updateMusicButton);
