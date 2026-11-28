// A puppy that runs in and drops rubbish until it is tapped.
// It only moves while the game clock runs, because the clock calls update().
const Puppy = (() => {
  const DROPS_PER_VISIT = 3; // it leaves by itself after this many
  const DROPS_PER_GAME = 8;  // so the house can always be finished

  // assets/puppy-<pose>.webp. The running dog is drawn facing left, the others
  // face the way given here, so each can be mirrored to look where it is going.
  const FACES = { run: "left", sniff: "right", sad: "left" };
  Object.keys(FACES).forEach((pose) => { new Image().src = `assets/puppy-${pose}.webp`; });

  // mode is "running", "sniffing", "sulking" (just tapped) or "leaving".
  let el, mode, wait, step, drops, spot;
  let dropped = 0;
  let host; // { nextSpot(), drop(spot), arrived(), shooed() }

  const between = (low, high) => low + Math.random() * (high - low);

  function setHost(game) {
    host = game;
  }

  function remove() {
    el?.remove();
    el = null;
  }

  function newGame() {
    remove();
    dropped = 0;
  }

  /** Called on entering a room: the first visit comes after a short wait. */
  function enterRoom() {
    remove();
    wait = between(6, 9);
  }

  function pose(name, facing) {
    const img = el.querySelector("img");
    img.src = `assets/puppy-${name}.webp`;
    el.dataset.pose = name;
    el.classList.toggle("mirrored", facing !== FACES[name]);
  }

  /** Runs to stand beside a spot, so the rubbish lands in front of its nose. */
  function runToSpot() {
    spot = host.nextSpot();
    const side = spot.x < 260 ? 1 : -1; // stay on screen at the left edge
    mode = "running";
    runTo(spot.x + side * 85, spot.y - 45);
  }

  function runTo(x, y) {
    pose("run", x < parseFloat(el.style.left) ? "left" : "right");
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  }

  function sniff() {
    mode = "sniffing";
    // Turn towards the rubbish.
    pose("sniff", spot.x < parseFloat(el.style.left) ? "left" : "right");
    host.drop(spot);
    drops++;
    dropped++;
    step = 0.9;
  }

  function arrive() {
    drops = 0;
    el = document.createElement("button");
    el.type = "button";
    el.id = "puppy";
    el.setAttribute("aria-label", "Shoo the puppy away");
    el.innerHTML = '<img alt="" draggable="false"><b>Tap me!</b>';
    el.addEventListener("pointerdown", shoo);
    el.addEventListener("click", shoo); // keyboard
    el.style.left = "-170px";
    el.style.top = `${roomHeight * 0.75}px`;
    $("items").append(el);
    void el.offsetWidth;
    runToSpot();
    step = 1.3;
    host.arrived();
  }

  function leave() {
    mode = "leaving";
    step = 1.2;
    el.classList.add("leaving");
    runTo(roomWidth + 220, parseFloat(el.style.top));
  }

  function shoo() {
    if (!el || mode === "sulking" || mode === "leaving") return;
    // Stop where it is and look sorry before running off.
    const { left, top } = getComputedStyle(el);
    el.style.left = left;
    el.style.top = top;
    mode = "sulking";
    step = 0.7;
    el.classList.add("leaving");
    pose("sad", "left");
    host.shooed();
  }

  /** Moves the visit on by a number of seconds of play. */
  function update(seconds) {
    if (!el) {
      if (dropped >= DROPS_PER_GAME) return;
      wait -= seconds;
      if (wait <= 0) arrive();
      return;
    }
    step -= seconds;
    if (step > 0) return;
    if (mode === "running") {
      sniff();
    } else if (mode === "sniffing") {
      if (drops >= DROPS_PER_VISIT || dropped >= DROPS_PER_GAME) return leave();
      runToSpot();
      step = 1.5;
    } else if (mode === "sulking") {
      leave();
    } else {
      remove();
      wait = between(13, 19);
    }
  }

  return { setHost, newGame, enterRoom, update, remove };
})();
