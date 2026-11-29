const SECONDS_PER_ROOM = 100; // the rooms share one timer
const PENALTY = 5;           // seconds lost for a wrong bin

// Points
const ITEM_POINTS = 10;      // for each item in the right bin
const MISTAKE_POINTS = 5;    // lost for a wrong bin; the score stops at 0
const CHORE_POINTS = 30;     // for each finished chore
const SECOND_POINTS = 1;     // for each second left when the house is clean
// Extra points for sorting soon after the last correct item (or entering the room).
const SPEED_BONUSES = [{ within: 3, points: 10, word: "Super fast!" },
                       { within: 6, points: 5, word: "Quick!" }];

// Rooms are played in this order. Each room needs assets/<id>.webp (tall)
// and assets/<id>-wide.webp (wide).
// x, y are an item's centre in the tall room; wx, wy in the wide room.
const ROOMS = [
  {
    id: "kitchen",
    name: "Kitchen",
    items: [
      { img: "banana-peel", name: "Banana peel", bin: "wet", x: 150, y: 735, wx: 120, wy: 535, width: 180,
        tip: "Fruit peels rot, so they are wet waste." },
      { img: "milk-carton", name: "Milk carton", bin: "dry", x: 390, y: 705, wx: 540, wy: 455, width: 125,
        tip: "An empty carton is packaging, so it is dry waste." },
      { img: "vegetable-scraps", name: "Vegetable scraps", bin: "wet", x: 620, y: 735, wx: 870, wy: 470, width: 180,
        tip: "Vegetable scraps can become compost: wet waste." },
      { img: "tin-can", name: "Tin can", bin: "dry", x: 130, y: 960, wx: 1255, wy: 515, width: 100,
        tip: "Metal can be recycled, so it is dry waste." },
      { img: "tea-leaves", name: "Used tea leaves", bin: "wet", x: 385, y: 1000, wx: 240, wy: 700, width: 165,
        tip: "Used tea leaves rot, so they are wet waste." },
      { img: "leftover-food", name: "Leftover food", bin: "wet", x: 625, y: 975, wx: 1160, wy: 705, width: 155,
        tip: "Leftover food is wet waste." },
    ],
  },
  {
    id: "bedroom",
    name: "Bedroom",
    items: [
      { img: "tv-remote", name: "TV remote", bin: "special", x: 100, y: 800, wx: 350, wy: 470, width: 90,
        tip: "A remote is e-waste, so it is special waste." },
      { img: "earphones", name: "Broken earphones", bin: "special", x: 265, y: 850, wx: 530, wy: 475, width: 155,
        tip: "Earphones are e-waste, so they are special waste." },
      { img: "old-phone", name: "Old phone", bin: "special", x: 405, y: 665, wx: 705, wy: 420, width: 70,
        tip: "Old phones are e-waste, so they are special waste." },
      { img: "charger", name: "Phone charger", bin: "special", x: 645, y: 660, wx: 905, wy: 435, width: 145,
        tip: "Chargers are e-waste, so they are special waste." },
      { img: "crumpled-paper", name: "Crumpled paper", bin: "dry", x: 610, y: 985, wx: 200, wy: 685, width: 125,
        tip: "Clean paper can be recycled: dry waste." },
      { img: "chips-wrapper", name: "Chips packet", bin: "dry", x: 160, y: 1010, wx: 1170, wy: 690, width: 205,
        tip: "An empty packet is packaging, so it is dry waste." },
      { img: "apple-core", name: "Apple core", bin: "wet", x: 405, y: 975, wx: 1270, wy: 530, width: 90,
        tip: "An apple core rots, so it is wet waste." },
    ],
  },
  {
    id: "bathroom",
    name: "Bathroom",
    items: [
      { img: "shampoo-bottle", name: "Shampoo bottle", bin: "dry", x: 395, y: 505, wx: 690, wy: 305, width: 65,
        tip: "An empty plastic bottle can be recycled: dry waste." },
      { img: "bandage", name: "Used bandage", bin: "sanitary", x: 290, y: 690, wx: 1285, wy: 555, width: 125,
        tip: "A used bandage is sanitary waste." },
      { img: "toothpaste-box", name: "Toothpaste box", bin: "dry", x: 630, y: 975, wx: 965, wy: 415, width: 75,
        tip: "A cardboard box can be recycled: dry waste." },
      { img: "sanitary-pad", name: "Wrapped sanitary pad", bin: "sanitary", x: 140, y: 1005, wx: 190, wy: 665, width: 165,
        tip: "Sanitary pads are sanitary waste." },
      { img: "diaper", name: "Used diaper", bin: "sanitary", x: 385, y: 1020, wx: 1165, wy: 690, width: 165,
        tip: "Diapers are sanitary waste." },
    ],
  },
];

// Floor places where the puppy can leave rubbish, for each layout.
const PUPPY_SPOTS = [
  { x: 110, y: 920, wx: 150, wy: 610 },
  { x: 270, y: 935, wx: 265, wy: 655 },
  { x: 505, y: 905, wx: 100, wy: 700 },
  { x: 665, y: 880, wx: 1130, wy: 605 },
  { x: 290, y: 1040, wx: 1290, wy: 640 },
  { x: 520, y: 1035, wx: 1105, wy: 700 },
];
// What the puppy carries in.
const PUPPY_RUBBISH = ["banana-peel", "apple-core", "crumpled-paper", "tin-can", "milk-carton", "chips-wrapper"];

// The jobs each room needs once its waste is sorted, in order (see chores.js).
// "why" is shown before the job starts, while the clock waits.
const CHORES = {
  kitchen: [
    { id: "sweep", name: "Sweep the kitchen waste", icon: "broom",
      why: "Food scraps attract flies, ants, cockroaches and rats. Put them in wet waste " +
           "so they can become compost." },
    { id: "dishes", name: "Wash the dishes", icon: "sponge",
      why: "Germs grow on leftover food. Clean, dry dishes help keep your family healthy." },
  ],
  bedroom: [
    { id: "bed", name: "Make the bed", icon: "teddy",
      why: "Shaking and spreading the bedding clears crumbs and dust, and keeps your room tidy." },
    { id: "books", name: "Arrange the books", icon: "book-4",
      why: "Books on a shelf stay unbent, are easy to find and don't trip anyone." },
  ],
  bathroom: [
    { id: "mirror", name: "Wipe the mirror", icon: "cloth",
      why: "Wiping away splashes and moisture helps prevent stains and mould." },
  ],
};
const CHORE_STEPS = 3; // a chore fills as much of the progress bar as 3 items

const TIME_LIMIT = SECONDS_PER_ROOM * ROOMS.length;
const BADGE_KEY = "home-clean-super-hero";
const BEST_KEY = "home-clean-best-score";
const BIN_NAMES = { wet: "Wet", dry: "Dry", sanitary: "Sanitary", special: "Special" };

const CHEERS = ["Yay!", "Great!", "Awesome!", "Super!"];
const GROANS = ["Oh no!", "Oops!", "Uh-oh!"];

const $ = (id) => document.getElementById(id);
const stage = $("stage");
const bins = [...document.querySelectorAll(".bin")];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// house holds this game's rubbish: one list of items for each room.
let house, roomIndex, timeLeft, mistakes, endsAt, lastTick, lastUpdate, ticker, pending;
let playing = false;

// This game's points, and the seconds of play since the last correct item.
let score, sinceDrop;

// How many chores each room has finished, and how far the one on screen has got.
let choresDone, choreShare = 0, doingChore = false;

// Size of the room in the layout being shown.
let wide, roomWidth, roomHeight;

const itemsLeft = (index) => house[index].filter((item) => !item.done).length;
const choresIn = (index) => CHORES[ROOMS[index].id];
const choresLeft = (index) => choresIn(index).length - choresDone[index];
const roomClean = (index) => !itemsLeft(index) && !choresLeft(index);
const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Steps finished and steps needed in a room: each item is one, each chore a few. */
function roomSteps(index) {
  const chores = choresDone[index] + (doingChore && index === roomIndex ? choreShare : 0);
  return [house[index].length - itemsLeft(index) + chores * CHORE_STEPS,
          house[index].length + choresIn(index).length * CHORE_STEPS];
}

function roomShare(index) {
  const [done, all] = roomSteps(index);
  return done / all;
}

function houseShare() {
  const [done, all] = ROOMS.map((room, index) => roomSteps(index))
    .reduce(([a, b], [c, d]) => [a + c, b + d]);
  return done / all;
}
const percent = (share) => Math.floor(share * 100);
const totalScore = () => score.sorted * ITEM_POINTS + score.speed +
  score.chores * CHORE_POINTS - score.penalty;
const clockText = (seconds) => {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

/** Moves an item back to its spot in the current layout. */
function resetItem(el, item) {
  el.classList.remove("dragging");
  el.style.left = `${wide ? item.wx : item.x}px`;
  el.style.top = `${wide ? item.wy : item.y}px`;
}

/** Picks the tall or wide layout and makes it fill as much of the window as it can. */
function fit() {
  const { clientWidth, clientHeight } = document.documentElement;
  const wasWide = wide;
  wide = clientWidth > clientHeight;
  // The stage may grow upwards, as far as the background pictures reach.
  let maxHeight;
  [roomWidth, roomHeight, maxHeight] = wide ? [1376, 768, 960] : [768, 1376, 1800];
  const scale = Math.min(clientWidth / roomWidth, clientHeight / roomHeight);
  document.body.classList.toggle("wide", wide);
  const height = Math.min(maxHeight, clientHeight / scale);
  stage.style.height = `${height}px`;
  stage.classList.toggle("short", !wide && height < 1500); // less room for menus
  stage.style.setProperty("--scale", scale);
  document.querySelectorAll(".item").forEach((el) => resetItem(el, el.item));
  Effects.reposition();
  Chores.layout();
  if (wide !== wasWide) Puppy.remove();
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

function setBar(id, share, label) {
  const bar = $(id);
  bar.querySelector("i").style.width = `${percent(share)}%`;
  bar.querySelector("span").textContent = label;
  bar.setAttribute("aria-valuenow", percent(share));
}

function updateHud() {
  $("timer").textContent = clockText(timeLeft);
  $("timer").classList.toggle("low", timeLeft <= 10);
  const share = roomShare(roomIndex);
  const todo = !doingChore ? `${itemsLeft(roomIndex)} left`
    : choresLeft(roomIndex) ? plural(choresLeft(roomIndex), "chore") : "all done";
  $("score").textContent = `\u2605 ${totalScore()}`;
  setBar("room-progress", share, `${percent(share)}% clean \u00b7 ${todo}`);
  // The room looks dingy until it is tidied.
  $("grime").style.opacity = 1 - share;
}

function tick() {
  const now = Date.now();
  timeLeft = Math.max(0, (endsAt - now) / 1000);
  $("timer").textContent = clockText(timeLeft);
  $("timer").classList.toggle("low", timeLeft <= 10);
  if (timeLeft === 0) return timeUp();
  const second = Math.ceil(timeLeft);
  if (second <= 10 && second !== lastTick) Sound.play("tick");
  lastTick = second;
  const passed = Math.min(0.5, (now - lastUpdate) / 1000);
  lastUpdate = now;
  sinceDrop += passed;
  if (!doingChore) Puppy.update(passed);
}

function makeItem(item) {
  const el = document.createElement("div");
  el.className = "item";
  el.dataset.name = item.name;
  el.innerHTML = `<img src="assets/${item.img}.webp" alt="${item.name}" draggable="false">`;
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
    const dropped = toRoom(event); // where the points pop up

    if (target.dataset.bin === item.bin) {
      el.classList.remove("dragging");
      el.classList.add("binned");
      item.done = true;
      Effects.clearMess(item);
      Effects.sparkle(wide ? item.wx : item.x, wide ? item.wy : item.y, 7, 80);
      const bonus = SPEED_BONUSES.find((speed) => sinceDrop <= speed.within);
      const earned = ITEM_POINTS + (bonus?.points ?? 0);
      sinceDrop = 0;
      score.sorted += 1;
      score.speed += bonus?.points ?? 0;
      score.fast += bonus ? 1 : 0;
      Effects.points(dropped.x, dropped.y, `+${earned}`, "good");
      Sound.play("correct");
      updateHud();
      const cheer = bonus?.word ?? pick(CHEERS);
      if (itemsLeft(roomIndex) === 0) {
        // A moment to see the last points, then the first chore.
        stopClock();
        Puppy.remove();
        Effects.hero("happy", `${cheer} All sorted!`, 1200);
        Sound.say("All sorted!");
        pending = setTimeout(showWhy, 1200);
        return;
      }
      Effects.hero("happy", `${cheer} ${BIN_NAMES[item.bin]} waste!`, 1800);
      Sound.say(cheer);
    } else {
      mistakes += 1;
      endsAt -= PENALTY * 1000;
      const lost = Math.min(MISTAKE_POINTS, totalScore());
      score.penalty += lost;
      Effects.points(dropped.x, dropped.y, lost ? `-${lost}` : `-${PENALTY}s`, "bad");
      target.classList.remove("shake");
      void target.offsetWidth; // restarts the animation
      target.classList.add("shake");
      resetItem(el, item);
      const groan = pick(GROANS);
      Sound.play("wrong");
      Sound.say(groan);
      const cost = lost ? `-${lost} points, -${PENALTY}s` : `-${PENALTY}s`;
      Effects.hero("sad", `${groan} ${item.tip} (${cost})`, 3200);
      updateHud();
      tick();
    }
  });

  el.addEventListener("pointercancel", () => { clearOver(); resetItem(el, item); });
  return el;
}

function addToRoom(item) {
  $("items").append(makeItem(item));
  Effects.addMess(item);
}

// What the puppy needs to know about the room it visits.
Puppy.setHost({
  /** A floor spot far from the rubbish already there. */
  nextSpot() {
    const room = house[roomIndex].filter((item) => !item.done);
    const space = (spot) => Math.min(Infinity, ...room.map((item) =>
      wide ? Math.hypot(item.wx - spot.wx, item.wy - spot.wy)
           : Math.hypot(item.x - spot.x, item.y - spot.y)));
    const spot = pick([...PUPPY_SPOTS].sort((a, b) => space(b) - space(a)).slice(0, 2));
    return { x: wide ? spot.wx : spot.x, y: wide ? spot.wy : spot.y, place: spot };
  },
  drop({ place }) {
    // Prefer rubbish that is not already in the room.
    const here = house[roomIndex].map((item) => item.img);
    const fresh = PUPPY_RUBBISH.filter((img) => !here.includes(img));
    const name = pick(fresh.length ? fresh : PUPPY_RUBBISH);
    const kind = ROOMS.flatMap((room) => room.items).find((item) => item.img === name);
    const item = { ...kind, ...place, width: kind.width * 0.85, done: false };
    house[roomIndex].push(item);
    addToRoom(item);
    Sound.play("bark");
    updateHud();
    const bar = $("room-progress");
    bar.classList.remove("setback");
    void bar.offsetWidth; // restarts the animation
    bar.classList.add("setback");
  },
  arrived() {
    Sound.play("bark");
    Sound.say("Uh-oh!");
    Effects.hero("sad", "A naughty puppy! Tap it to shoo it away!", 3000);
  },
  shooed() {
    Sound.play("yelp");
    Sound.say("Shoo!");
    Effects.hero("happy", "Shoo! Off you go, puppy!", 1800);
  },
});

/** Shows one screen: "home", "help", "rooms", "game" or "result". */
function showScreen(name) {
  clearTimeout(pending);
  $("home").hidden = name !== "home";
  $("help").hidden = name !== "help";
  $("rooms").hidden = name !== "rooms";
  $("panel").hidden = name !== "result";
  stage.classList.toggle("at-home", ["home", "help", "rooms"].includes(name));
  stage.classList.toggle("result", name === "result");
  $("to-rooms").disabled = false;
  stage.classList.toggle("credited", name === "home"); // shows the logos
  Effects.confetti(false);
}

function startClock() {
  stopClock();
  lastUpdate = Date.now();
  endsAt = lastUpdate + timeLeft * 1000;
  playing = true;
  ticker = setInterval(tick, 100);
}

function stopClock() {
  playing = false;
  clearInterval(ticker);
}

/** Explains why the room's next chore matters. The clock waits. */
function showWhy() {
  const chore = choresIn(roomIndex)[choresDone[roomIndex]];
  stopClock();
  Puppy.remove();
  Effects.reset();
  Chores.stop();
  doingChore = true;
  choreShare = 0;
  stage.classList.add("chore");
  updateHud();
  $("why-icon").src = `assets/${chore.icon}.webp`;
  $("why-title").textContent = chore.name;
  $("why-text").textContent = chore.why;
  $("why").hidden = false;
  Sound.say(chore.name);
}

/** Starts the chore that has just been explained, and the clock again. */
function startChore() {
  const chore = choresIn(roomIndex)[choresDone[roomIndex]];
  $("why").hidden = true;
  startClock();
  Chores.start(chore.id, {
    progress(share) {
      choreShare = share;
      updateHud();
    },
    done() {
      tick(); // the time may have run out since the last tick
      if (!playing) return;
      choresDone[roomIndex] += 1;
      choreShare = 0;
      score.chores += 1;
      updateHud();
      Effects.points(roomWidth / 2, roomHeight * 0.6, `+${CHORE_POINTS}`, "good");
      if (!choresLeft(roomIndex)) return roomCleared();
      stopClock();
      Sound.play("room");
      Effects.hero("happy", "Brilliant! One more job here.", 1500);
      pending = setTimeout(showWhy, 1500);
    },
  });
}

/** Stops play and clears away everything in the room. */
function leaveRoom() {
  stopClock();
  Puppy.remove();
  Effects.reset();
  Chores.stop();
  $("why").hidden = true;
  doingChore = false;
  stage.classList.remove("chore");
  $("items").replaceChildren();
}

function showHome() {
  leaveRoom();
  document.body.dataset.room = "home";
  $("trophy").hidden = !hasBadge();
  $("home-best").hidden = !getBest();
  $("home-best").textContent = `\u{1F3C6} Best score so far: ${getBest()}`;
  showScreen("home");
}

function startGame() {
  leaveRoom();
  house = ROOMS.map((room) => room.items.map((item) => ({ ...item, done: false })));
  timeLeft = TIME_LIMIT;
  mistakes = 0;
  score = { sorted: 0, fast: 0, speed: 0, penalty: 0, chores: 0 };
  choresDone = ROOMS.map(() => 0);
  Puppy.newGame();
  showRooms("Which room will you clean first?");
}

function makeRoomCard(room, index) {
  const left = itemsLeft(index);
  const clean = roomClean(index);
  const status = clean ? "\u2728 Sparkling clean"
    : left ? `${left} items + ${plural(choresLeft(index), "chore")}`
    : `${plural(choresLeft(index), "chore")} left`;
  const card = document.createElement("button");
  card.type = "button";
  card.className = clean ? "room-card clean" : "room-card";
  card.disabled = clean;
  card.innerHTML =
    `<img src="assets/${room.id}-wide.webp" alt="">` +
    `<span><strong>${room.name}</strong>` +
    `<small>${status}</small>` +
    `<span class="mini"><i style="width: ${percent(roomShare(index))}%"></i></span></span>`;
  card.addEventListener("click", () => {
    Sound.unlock();
    Sound.play("tap");
    enterRoom(index);
  });
  return card;
}

/** The room menu. The clock waits while the player chooses. */
function showRooms(note) {
  leaveRoom();
  document.body.dataset.room = "home";
  const share = houseShare();
  $("rooms-time").textContent = clockText(timeLeft);
  $("rooms-score").textContent = `\u2605 ${totalScore()}`;
  $("rooms-note").textContent = note;
  setBar("house-progress", share, `House ${percent(share)}% clean`);
  $("room-list").replaceChildren(...ROOMS.map(makeRoomCard));
  showScreen("rooms");
}

/** Shows a room and starts its clock from the time that is left. */
function enterRoom(index) {
  leaveRoom();
  roomIndex = index;
  const room = ROOMS[index];
  showScreen("game");
  document.body.dataset.room = room.id;
  $("room").textContent = room.name;
  house[index].filter((item) => !item.done).forEach(addToRoom);
  Puppy.enterRoom();
  sinceDrop = 0;
  if (!itemsLeft(index)) return showWhy();
  startClock();
  updateHud();
  Effects.hero("happy", `Let's clean the ${room.name.toLowerCase()}!`, 1800);
}

function roomCleared() {
  stopClock();
  Puppy.remove();
  $("to-rooms").disabled = true;
  const { name } = ROOMS[roomIndex];
  const finished = ROOMS.every((room, index) => roomClean(index));
  Effects.celebrate();
  Effects.hero("happy", `Wow! The ${name.toLowerCase()} is sparkling!`, 2600);
  Sound.play(finished ? "win" : "room");
  Sound.say("Hooray!");
  pending = setTimeout(
    () => (finished ? win() : showRooms(`${name} clean! Choose the next room.`)), 2600);
}

// The best score is remembered on this device. Some browsers block storage,
// so it is also kept here while the page is open.
let bestSoFar = 0;

function getBest() {
  try { bestSoFar = Math.max(bestSoFar, Number(localStorage.getItem(BEST_KEY)) || 0); } catch {}
  return bestSoFar;
}

function saveBest(points) {
  bestSoFar = points;
  try { localStorage.setItem(BEST_KEY, points); } catch {}
}

/** Counts up the score, lists where it came from and updates the best score. */
function showScore(timeBonus) {
  const final = totalScore() + timeBonus;
  const rows = [
    [`Items sorted (${score.sorted})`, `+${score.sorted * ITEM_POINTS}`],
    [`Speed bonus (${score.fast} fast)`, `+${score.speed}`],
    [`Chores done (${score.chores})`, `+${score.chores * CHORE_POINTS}`],
    [`Time bonus (${Math.floor(timeLeft)}s left)`, `+${timeBonus}`],
    [`Mistakes (${mistakes})`, score.penalty ? `\u2212${score.penalty}` : "0"],
  ];
  $("score-sheet").innerHTML =
    rows.map(([label, points]) => `<tr><td>${label}</td><td>${points}</td></tr>`).join("");

  const beaten = final > getBest();
  if (beaten) saveBest(final);
  $("best").textContent = beaten
    ? `\u{1F3C6} New best score: ${final}!`
    : `\u{1F3C6} Best score so far: ${getBest()}`;
  $("best").classList.toggle("new", beaten);
  Effects.countUp($("final-score"), final, () => Sound.play("correct"));
}

/** scene is "win" or "lose". */
function showResult(scene, title, text) {
  leaveRoom();
  showScreen("result");
  document.body.dataset.room = scene;
  $("panel-title").textContent = title;
  $("panel-text").textContent = text;
  $("play").textContent = scene === "win" ? "Play again" : "Try again";
  $("medal").hidden = scene !== "win";
  $("panel").classList.toggle("won", scene === "win");
  stage.classList.toggle("credited", scene === "win");
  Effects.confetti(scene === "win");
  showScore(scene === "win" ? Math.floor(timeLeft) * SECOND_POINTS : 0);
}

function win() {
  saveBadge();
  Sound.say("Super hero!");
  showResult("win", "Super Hero!",
    `You cleaned the house in ${Math.round(TIME_LIMIT - timeLeft)} seconds.`);
}

function timeUp() {
  const share = houseShare();
  Sound.play("timeUp");
  showResult("lose", "Time's up!", `The house is ${percent(share)}% clean.`);
}

// The badge is remembered on this device. Some browsers block storage.
function saveBadge() {
  try { localStorage.setItem(BADGE_KEY, "yes"); } catch {}
}

function hasBadge() {
  try { return localStorage.getItem(BADGE_KEY) === "yes"; } catch { return false; }
}

$("rules").textContent =
  `Sort the waste, then do each room's chores. You have ${TIME_LIMIT / 60} minutes. ` +
  `A wrong bin costs ${MISTAKE_POINTS} points and ${PENALTY} seconds.`;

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
onTap("play", startGame);
onTap("to-home", showHome);
onTap("quit", showHome);
onTap("to-rooms", () => showRooms("The clock is paused. Choose a room."));
onTap("why-start", startChore);
onTap("why-back", () => showRooms("The clock is paused. Choose a room."));
onTap("sound", () => { Sound.toggle(); updateSoundButton(); });

// Fetch the pictures early, so that no screen has to wait for them.
const SCENES = [...ROOMS.map((room) => room.id), "home", "win", "lose"];
const PICTURES = [
  ...SCENES.flatMap((name) => [`${name}.webp`, `${name}-wide.webp`]),
  ...ROOMS.flatMap((room) => room.items.map((item) => `${item.img}.webp`)),
  "hero-happy.webp", "hero-sad.webp", "badge.webp",
  "logo-lsgd.webp", "logo-nirmalam.webp", "logo-suchitwa.webp",
  ...["broom", "dustpan", "sponge", "cloth", "foam", "sink", "bed-bare", "bookshelf", "mirror",
      "reflection", "fog", "blanket-messy", "blanket-neat", "pillow-messy-1", "pillow-messy-2",
      "pillow-neat-1", "pillow-neat-2", "teddy"].map((name) => `${name}.webp`),
  ...[1, 2, 3, 4, 5, 6].flatMap((n) => [`waste-${n}.webp`, `book-${n}.webp`]),
  ...["plate", "bowl", "tumbler", "pan"].flatMap((n) => [`${n}-dirty.webp`, `${n}-clean.webp`]),
];
// Kept in a list so the browser holds on to them.
const preloaded = PICTURES.map((file) => Object.assign(new Image(), { src: `assets/${file}` }));

updateSoundButton();
showHome();
