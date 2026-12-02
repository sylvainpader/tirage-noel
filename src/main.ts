import { pickIndex } from "./draw.ts";

const canvas = document.querySelector<HTMLCanvasElement>("#wheel")!;
const context = canvas.getContext("2d")!;
const result = document.querySelector<HTMLElement>("#result")!;
const spin = document.querySelector<HTMLButtonElement>("#spin")!;
const preset = new URLSearchParams(location.hash.slice(1));
const names = [
  ...new Set(
    (preset.get("p") ?? "")
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean),
  ),
].slice(0, 12);
const labels = names.length > 1 ? names : Array<string>(8).fill("✦");
let rotation = 0;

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

paint(labels);
if (names.length < 2) {
  spin.hidden = true;
  result.textContent = "Ouvre le lien de la roue qui contient les prénoms.";
} else {
  result.textContent = names.join(" · ");
}

spin.addEventListener("click", () => {
  if (spin.disabled || names.length < 2) return;
  const winner = pickIndex(names.length);
  const target = (fullTurn - (winner * fullTurn) / names.length) % fullTurn;
  const advance = ((target - rotation + fullTurn) % fullTurn) + 5 * fullTurn;
  const finish = () => {
    rotation = target;
    paint(names, rotation);
    result.textContent = "La roue a choisi : " + names[winner] + " !";
    spin.textContent = "Relancer la roue";
    spin.disabled = false;
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    finish();
    return;
  }
  spin.disabled = true;
  result.textContent = "La roue tourne…";
  let start: number | undefined;
  function animate(now: number) {
    start ??= now;
    const fraction = Math.min(1, (now - start) / 3200);
    if (fraction === 1) {
      finish();
      return;
    }
    paint(names, rotation + advance * (1 - (1 - fraction) ** 4));
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
});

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
