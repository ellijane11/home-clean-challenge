// A puppy that runs in and drops rubbish until it is tapped.
// It only moves while the game clock runs, because the clock calls update().
const Puppy = (() => {
  const DROPS_PER_VISIT = 3; // it leaves by itself after this many
  const DROPS_PER_GAME = 8;  // so the house can always be finished

  let el, wait, step, drops, spot, leaving;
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

  function runTo(x, y) {
    el.classList.toggle("backwards", x < parseFloat(el.style.left));
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  }

  function arrive() {
    drops = 0;
    leaving = false;
    spot = host.nextSpot();
    el = document.createElement("button");
    el.type = "button";
    el.id = "puppy";
    el.setAttribute("aria-label", "Shoo the puppy away");
    el.innerHTML = '<img src="assets/puppy.svg" alt="" draggable="false"><b>Tap me!</b>';
    el.style.left = "-160px";
    el.style.top = `${spot.y - 40}px`;
    el.addEventListener("pointerdown", shoo);
    el.addEventListener("click", shoo); // keyboard
    $("items").append(el);
    void el.offsetWidth;
    runTo(spot.x, spot.y - 40);
    step = 1.3;
    host.arrived();
  }

  function leave() {
    leaving = true;
    step = 1.1;
    el.classList.add("leaving");
    runTo(roomWidth + 220, parseFloat(el.style.top));
  }

  function shoo() {
    if (!el || leaving) return;
    leave();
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
    if (leaving) {
      remove();
      wait = between(13, 19);
      return;
    }
    host.drop(spot);
    drops++;
    dropped++;
    if (drops >= DROPS_PER_VISIT || dropped >= DROPS_PER_GAME) return leave();
    spot = host.nextSpot();
    runTo(spot.x, spot.y - 40);
    step = 2.4;
  }

  return { setHost, newGame, enterRoom, update, remove };
})();
