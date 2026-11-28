const SECONDS_PER_ROOM = 60; // the rooms share one timer
const PENALTY = 5;           // seconds lost for a wrong bin

// Rooms are played in this order. Each room needs assets/<id>.webp (tall)
// and assets/<id>-wide.webp (wide).
// x, y are an item's centre in the tall room; wx, wy in the wide room.
const ROOMS = [
  {
    id: "kitchen",
    name: "Kitchen",
    items: [
      { img: "banana-peel", name: "Banana peel", bin: "wet", x: 150, y: 735, wx: 120, wy: 535, width: 190,
        tip: "Fruit peels rot, so they are wet waste." },
      { img: "milk-carton", name: "Milk carton", bin: "dry", x: 390, y: 705, wx: 540, wy: 455, width: 140,
        tip: "An empty carton is packaging, so it is dry waste." },
      { img: "vegetable-scraps", name: "Vegetable scraps", bin: "wet", x: 620, y: 735, wx: 870, wy: 470, width: 190,
        tip: "Vegetable scraps can become compost: wet waste." },
      { img: "tin-can", name: "Tin can", bin: "dry", x: 130, y: 960, wx: 1255, wy: 515, width: 115,
        tip: "Metal can be recycled, so it is dry waste." },
      { img: "tea-leaves", name: "Used tea leaves", bin: "wet", x: 385, y: 1000, wx: 240, wy: 700, width: 180,
        tip: "Used tea leaves rot, so they are wet waste." },
      { img: "leftover-food", name: "Leftover food", bin: "wet", x: 625, y: 975, wx: 1160, wy: 705, width: 170,
        tip: "Leftover food is wet waste." },
    ],
  },
  {
    id: "bedroom",
    name: "Bedroom",
    items: [
      { img: "tv-remote", name: "TV remote", bin: "special", x: 100, y: 800, wx: 350, wy: 470, width: 100,
        tip: "A remote is e-waste, so it is special waste." },
      { img: "earphones", name: "Broken earphones", bin: "special", x: 265, y: 850, wx: 530, wy: 475, width: 165,
        tip: "Earphones are e-waste, so they are special waste." },
      { img: "old-phone", name: "Old phone", bin: "special", x: 405, y: 665, wx: 705, wy: 420, width: 80,
        tip: "Old phones are e-waste, so they are special waste." },
      { img: "charger", name: "Phone charger", bin: "special", x: 645, y: 660, wx: 905, wy: 435, width: 160,
        tip: "Chargers are e-waste, so they are special waste." },
      { img: "crumpled-paper", name: "Crumpled paper", bin: "dry", x: 610, y: 985, wx: 200, wy: 685, width: 135,
        tip: "Clean paper can be recycled: dry waste." },
      { img: "chips-wrapper", name: "Chips packet", bin: "dry", x: 160, y: 1010, wx: 1170, wy: 690, width: 220,
        tip: "An empty packet is packaging, so it is dry waste." },
      { img: "apple-core", name: "Apple core", bin: "wet", x: 405, y: 975, wx: 1270, wy: 530, width: 100,
        tip: "An apple core rots, so it is wet waste." },
    ],
  },
  {
    id: "bathroom",
    name: "Bathroom",
    items: [
      { img: "shampoo-bottle", name: "Shampoo bottle", bin: "dry", x: 395, y: 505, wx: 690, wy: 305, width: 75,
        tip: "An empty plastic bottle can be recycled: dry waste." },
      { img: "bandage", name: "Used bandage", bin: "sanitary", x: 290, y: 690, wx: 1285, wy: 555, width: 140,
        tip: "A used bandage is sanitary waste." },
      { img: "toothpaste-box", name: "Toothpaste box", bin: "dry", x: 630, y: 975, wx: 965, wy: 415, width: 85,
        tip: "A cardboard box can be recycled: dry waste." },
      { img: "sanitary-pad", name: "Wrapped sanitary pad", bin: "sanitary", x: 140, y: 1005, wx: 190, wy: 665, width: 180,
        tip: "Sanitary pads are sanitary waste." },
      { img: "diaper", name: "Used diaper", bin: "sanitary", x: 385, y: 1020, wx: 1165, wy: 690, width: 180,
        tip: "Diapers are sanitary waste." },
    ],
  },
];

const TIME_LIMIT = SECONDS_PER_ROOM * ROOMS.length;
const BADGE_KEY = "home-clean-super-hero";
const BIN_NAMES = { wet: "Wet", dry: "Dry", sanitary: "Sanitary", special: "Special" };

const $ = (id) => document.getElementById(id);
const stage = $("stage");
const bins = [...document.querySelectorAll(".bin")];

let roomIndex, timeLeft, remaining, mistakes, endsAt, ticker, tipTimer;
let playing = false;
let afterPanel = startGame; // what the panel's button does next
let lastTick; // the last second that made a ticking sound

// Size of the room in the layout being shown.
let wide, roomWidth, roomHeight;

/** Moves an item back to its spot in the current layout. */
function resetItem(el, item) {
  el.classList.remove("dragging");
  el.style.left = `${wide ? item.wx : item.x}px`;
  el.style.top = `${wide ? item.wy : item.y}px`;
}

/** Picks the tall or wide layout and makes it fill as much of the window as it can. */
function fit() {
  const { clientWidth, clientHeight } = document.documentElement;
  wide = clientWidth > clientHeight;
  // The stage may grow upwards, as far as the background pictures reach.
  let maxHeight;
  [roomWidth, roomHeight, maxHeight] = wide ? [1376, 768, 960] : [768, 1376, 1800];
  const scale = Math.min(clientWidth / roomWidth, clientHeight / roomHeight);
  document.body.classList.toggle("wide", wide);
  stage.style.height = `${Math.min(maxHeight, clientHeight / scale)}px`;
  stage.style.setProperty("--scale", scale);
  document.querySelectorAll(".item").forEach((el) => resetItem(el, el.item));
}
addEventListener("resize", fit);
fit();

/** Converts a pointer position on screen into room coordinates. */
function toRoom(event) {
  const box = $("items").getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * roomWidth,
    y: ((event.clientY - box.top) / box.height) * roomHeight,
  };
}

function binAt(event) {
  return bins.find((bin) => {
    const box = bin.getBoundingClientRect();
    return event.clientX >= box.left && event.clientX <= box.right &&
           event.clientY >= box.top && event.clientY <= box.bottom;
  });
}

function showTip(text, kind) {
  const tip = $("tip");
  tip.textContent = text;
  tip.className = `show ${kind}`;
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => tip.classList.remove("show"), 2500);
}

function updateHud() {
  const seconds = Math.ceil(timeLeft);
  $("timer").textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  $("timer").classList.toggle("low", seconds <= 10);
  $("left").textContent = `${remaining} left`;
}

function tick() {
  timeLeft = Math.max(0, (endsAt - Date.now()) / 1000);
  updateHud();
  if (timeLeft === 0) return timeUp();
  const second = Math.ceil(timeLeft);
  if (second <= 10 && second !== lastTick) Sound.play("tick");
  lastTick = second;
}

function makeItem(item) {
  const el = document.createElement("img");
  el.className = "item";
  el.src = `assets/${item.img}.webp`;
  el.alt = item.name;
  el.draggable = false;
  el.style.setProperty("--width", `${item.width}px`);
  el.item = item;

  const place = (x, y) => { el.style.left = `${x}px`; el.style.top = `${y}px`; };
  resetItem(el, item);

  const clearOver = () => bins.forEach((bin) => bin.classList.remove("over"));

  el.addEventListener("pointerdown", (event) => {
    if (!playing) return;
    Sound.unlock();
    Sound.play("tap");
    el.setPointerCapture(event.pointerId);
    el.classList.add("dragging");
    const p = toRoom(event);
    place(p.x, p.y);
    showTip(item.name, "good");
  });

  el.addEventListener("pointermove", (event) => {
    if (!el.classList.contains("dragging")) return;
    const p = toRoom(event);
    place(p.x, p.y);
    const target = binAt(event);
    bins.forEach((bin) => bin.classList.toggle("over", bin === target));
  });

  el.addEventListener("pointerup", (event) => {
    if (!el.classList.contains("dragging")) return;
    const target = binAt(event);
    clearOver();
    if (playing) tick(); // the time may have run out since the last tick
    if (!playing || !target) return resetItem(el, item);

    if (target.dataset.bin === item.bin) {
      el.classList.remove("dragging");
      el.classList.add("binned");
      remaining -= 1;
      showTip(`Correct! ${BIN_NAMES[item.bin]} waste.`, "good");
      updateHud();
      Sound.play("correct");
      if (remaining === 0) roomCleared();
    } else {
      mistakes += 1;
      Sound.play("wrong");
      endsAt -= PENALTY * 1000;
      target.classList.remove("shake");
      void target.offsetWidth; // restarts the animation
      target.classList.add("shake");
      resetItem(el, item);
      showTip(`-${PENALTY} seconds. ${item.tip}`, "bad");
      tick();
    }
  });

  el.addEventListener("pointercancel", () => { clearOver(); resetItem(el, item); });
  return el;
}

/** Shows a room and starts its clock from the time that is left. */
function enterRoom(index) {
  roomIndex = index;
  const room = ROOMS[index];
  document.body.dataset.room = room.id;
  $("room").textContent = room.name;
  remaining = room.items.length;
  $("items").replaceChildren(...room.items.map(makeItem));
  $("panel").hidden = true;
  stage.classList.remove("result");
  clearTimeout(tipTimer);
  $("tip").className = "";
  endsAt = Date.now() + timeLeft * 1000;
  playing = true;
  updateHud();
  ticker = setInterval(tick, 200);
}

/** Switches between the home screen, the how-to-play screen and the rooms. */
function showScreen(name) {
  $("home").hidden = name !== "home";
  $("help").hidden = name !== "help";
  $("panel").hidden = true;
  stage.classList.toggle("at-home", name !== "game");
  stage.classList.remove("result");
}

function showHome() {
  stopClock();
  $("items").replaceChildren();
  document.body.dataset.room = "home";
  $("trophy").hidden = !hasBadge();
  showScreen("home");
}

function startGame() {
  showScreen("game");
  timeLeft = TIME_LIMIT;
  mistakes = 0;
  enterRoom(0);
}

function stopClock() {
  playing = false;
  clearInterval(ticker);
}

/** scene is "win" or "lose" for a final result, and left out between rooms. */
function showPanel(title, text, button, next, scene) {
  $("panel").classList.toggle("scenic", Boolean(scene));
  stage.classList.toggle("result", Boolean(scene));
  if (scene) document.body.dataset.room = scene;
  $("panel-title").textContent = title;
  $("panel-text").textContent = text;
  $("play").textContent = button;
  $("badge").hidden = true;
  $("to-home").hidden = !scene;
  afterPanel = next;
  $("panel").hidden = false;
}

function roomCleared() {
  stopClock(); // the clock pauses between rooms
  const room = ROOMS[roomIndex];
  const next = ROOMS[roomIndex + 1];
  if (next) {
    Sound.play("room");
    showPanel(`${room.name} clean!`,
      `Time left: ${Math.ceil(timeLeft)} seconds\nNext: the ${next.name.toLowerCase()}`,
      "Next room", () => enterRoom(roomIndex + 1));
  } else {
    saveBadge();
    Sound.play("win");
    showPanel("Super Hero!",
      `You cleaned the whole house.\nTime used: ${Math.round(TIME_LIMIT - timeLeft)} seconds\nMistakes: ${mistakes}`,
      "Play again", startGame, "win");
    $("badge").hidden = false;
  }
}

// The badge is remembered on this device. Some browsers block storage.
function saveBadge() {
  try { localStorage.setItem(BADGE_KEY, "yes"); } catch {}
}

function hasBadge() {
  try { return localStorage.getItem(BADGE_KEY) === "yes"; } catch { return false; }
}

function timeUp() {
  stopClock();
  Sound.play("timeUp");
  showPanel("Time's up!",
    `Room: ${ROOMS[roomIndex].name}\nItems left: ${remaining}\nMistakes: ${mistakes}`,
    "Try again", startGame, "lose");
}

$("rules").textContent =
  `Drag each item into the right bin. Clean ${ROOMS.length} rooms in ` +
  `${TIME_LIMIT / 60} minutes. A wrong bin costs ${PENALTY} seconds.`;

function updateSoundButton() {
  const muted = Sound.isMuted();
  $("sound").textContent = muted ? "\u{1F507}" : "\u{1F50A}";
  $("sound").setAttribute("aria-label", muted ? "Turn sound on" : "Turn sound off");
}

// Every button unlocks sound and clicks.
function onTap(id, action) {
  $(id).addEventListener("click", () => {
    Sound.unlock();
    action();
    Sound.play("tap");
  });
}

onTap("start", startGame);
onTap("help-play", startGame);
onTap("show-help", () => showScreen("help"));
onTap("help-back", () => showScreen("home"));
onTap("play", () => afterPanel());
onTap("to-home", showHome);
onTap("sound", () => { Sound.toggle(); updateSoundButton(); });

updateSoundButton();
showHome();
