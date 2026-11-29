// The talking hero, the flies and smells around rubbish, and sparkles.
const Effects = (() => {
  const SMELL = '<svg viewBox="0 0 90 90"><path d="M20 82c-14-18 14-26 0-46S24 18 22 8"/>' +
    '<path d="M46 86c-14-20 14-30 0-52S50 14 48 2"/><path d="M72 82c-14-18 14-26 0-46s4-18 2-28"/></svg>';

  const messByItem = new Map();
  let messCount = 0;
  let heroTimer;

  function position(item, el) {
    const x = wide ? item.wx : item.x;
    const y = wide ? item.wy : item.y;
    const smell = el.classList.contains("smell");
    el.style.left = `${x + (smell ? 0 : 55)}px`;
    el.style.top = `${y - (smell ? 85 : 45)}px`;
  }

  /** Gives an item a smell cloud or a fly, taking turns. */
  function addMess(item) {
    const el = document.createElement("div");
    const smell = messCount++ % 2 === 0;
    el.className = `mess ${smell ? "smell" : "fly"}`;
    el.innerHTML = smell ? SMELL : "<i></i>";
    el.style.setProperty("--delay", `${-Math.random() * 2}s`);
    messByItem.set(item, el);
    position(item, el);
    $("items").append(el);
  }

  function clearMess(item) {
    const el = messByItem.get(item);
    if (!el) return;
    messByItem.delete(item);
    el.classList.add("gone");
    setTimeout(() => el.remove(), 500);
  }

  function reposition() {
    messByItem.forEach((el, item) => position(item, el));
  }

  function sparkle(x, y, count = 8, spread = 110) {
    for (let i = 0; i < count; i++) {
      const star = document.createElement("span");
      star.className = "sparkle";
      star.textContent = "✦";
      star.style.left = `${x + (Math.random() - 0.5) * spread * 2}px`;
      star.style.top = `${y + (Math.random() - 0.5) * spread * 2}px`;
      star.style.fontSize = `${26 + Math.random() * 44}px`;
      star.style.animationDelay = `${Math.random() * 0.35}s`;
      $("items").append(star);
      setTimeout(() => star.remove(), 1600);
    }
  }

  /** Points that float up from where an item was dropped. kind is "good" or "bad". */
  function points(x, y, text, kind) {
    const label = document.createElement("span");
    label.className = `points ${kind}`;
    label.textContent = text;
    label.style.left = `${x}px`;
    label.style.top = `${y - 60}px`;
    $("items").append(label);
    setTimeout(() => label.remove(), 1200);
  }

  /** Sparkles all over a room that has just been cleaned. */
  function celebrate() {
    for (let i = 0; i < 9; i++) {
      setTimeout(() => sparkle(
        roomWidth * (0.1 + Math.random() * 0.8),
        roomHeight * (0.3 + Math.random() * 0.55), 7), i * 160);
    }
  }

  /** The hero pops up and says something. mood is "happy" or "sad". */
  function hero(mood, text, duration = 2600) {
    const box = $("hero");
    $("hero-face").src = `assets/hero-${mood}.webp`;
    $("hero-text").textContent = text;
    box.className = "";
    void box.offsetWidth; // restarts the animation
    box.className = `show ${mood}`;
    clearTimeout(heroTimer);
    heroTimer = setTimeout(() => box.classList.remove("show"), duration);
  }

  function reset() {
    messByItem.clear();
    clearTimeout(heroTimer);
    $("hero").className = "";
  }

  return { addMess, clearMess, reposition, sparkle, points, celebrate, hero, reset };
})();
