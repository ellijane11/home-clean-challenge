// The hands-on jobs the rooms need once their waste is sorted: sweeping,
// washing up, making the bed, arranging books and wiping the mirror.
const Chores = (() => {
  let box, job; // the layer on screen, and the chore in progress

  const art = (name) => `assets/${name}.webp`;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  // ---- Helpers ----

  function add(tag, className, parent = box) {
    const el = document.createElement(tag);
    el.className = className;
    parent.append(el);
    return el;
  }

  function picture(name, className, parent = box) {
    const img = add("img", className, parent);
    img.src = art(name);
    img.alt = "";
    img.draggable = false;
    return img;
  }

  /** Puts an element's centre at x, y, in room pixels or in a close-up's 1024 grid. */
  function place(el, x, y, grid) {
    el.style.left = grid ? `${(x / grid) * 100}%` : `${x}px`;
    el.style.top = grid ? `${(y / grid) * 100}%` : `${y}px`;
  }

  /** Follows a finger or mouse that is held down on el. */
  function drag(el, toPoint, { start, move, end }) {
    let last = null;
    el.addEventListener("pointerdown", (event) => {
      if (job.finished) return;
      event.preventDefault();
      Sound.unlock();
      el.setPointerCapture(event.pointerId);
      last = toPoint(event);
      start?.(last);
    });
    el.addEventListener("pointermove", (event) => {
      if (!last) return;
      const point = toPoint(event);
      move?.(point, last);
      last = point;
    });
    const stop = () => {
      if (!last) return;
      const point = last;
      last = null;
      end?.(point);
    };
    el.addEventListener("pointerup", stop);
    el.addEventListener("pointercancel", stop);
  }

  /** A square picture in the middle of the screen. Its grid is 1024 x 1024. */
  function closeup(background) {
    add("div", "shade");
    const view = add("div", "closeup");
    picture(background, "backdrop-art", view);
    view.toGrid = (event) => {
      const rect = view.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * 1024,
        y: ((event.clientY - rect.top) / rect.height) * 1024,
      };
    };
    return view;
  }

  function glint(parent, x, y, grid, count = 6, spread = 90) {
    for (let i = 0; i < count; i++) {
      const star = add("span", "sparkle", parent);
      star.textContent = "✦";
      place(star, x + (Math.random() - 0.5) * spread * 2, y + (Math.random() - 0.5) * spread * 2, grid);
      star.style.fontSize = `${26 + Math.random() * 40}px`;
      star.style.animationDelay = `${Math.random() * 0.25}s`;
      setTimeout(() => star.remove(), 1400);
    }
  }

  function say(text) {
    job.hint.textContent = text;
  }

  /** Runs something later, unless the chore has been left by then. */
  function later(milliseconds, action) {
    const mine = job;
    setTimeout(() => { if (job === mine) action(); }, milliseconds);
  }

  /** Plays the brushing noise now and then while something is being rubbed. */
  function rubbing(distance) {
    job.rubbed = (job.rubbed ?? 0) + distance;
    if (job.rubbed > 160) {
      job.rubbed = 0;
      Sound.play("swish");
    }
  }

  function report(share) {
    job.progress(Math.min(1, share));
    if (share >= 1 && !job.finished) {
      job.finished = true;
      box.classList.add("finished");
      job.done();
    }
  }

  // ---- Sweep the kitchen waste ----

  // Where everything lies on the kitchen floor, in room coordinates.
  const FLOOR = {
    tall: {
      heaps: [[115, 1075], [330, 1050], [530, 1090], [140, 1240], [335, 1180], [270, 1295]],
      pan: [630, 1225], bin: [135, 1180], area: [50, 720, 1030, 1310], reach: 105, catch: 135,
    },
    wide: {
      heaps: [[150, 690], [300, 718], [450, 668], [570, 722], [700, 676], [820, 718]],
      pan: [1090, 685], bin: [850, 650], area: [60, 1310, 625, 735], reach: 90, catch: 120,
    },
  };

  function sweep() {
    say("Sweep all the waste into the dustpan!");
    const surface = add("div", "sweep-surface");
    const pan = add("div", "pan");
    picture("dustpan", "", pan);
    const heaps = [1, 2, 3, 4, 5, 6].map((n) => ({ el: picture(`waste-${n}`, "heap"), caught: false }));
    const bin = picture("bin-wet", "sweep-bin");
    const broom = picture("broom", "broom waiting");
    let emptying = false;
    const floor = () => FLOOR[wide ? "wide" : "tall"];

    job.layout = () => {
      const { heaps: spots, pan: [px, py], bin: [bx, by] } = floor();
      heaps.forEach((heap, i) => {
        if (heap.caught) return;
        [heap.x, heap.y] = spots[i];
        place(heap.el, heap.x, heap.y);
      });
      place(pan, px, py);
      place(bin, bx, by);
      if (broom.classList.contains("waiting")) place(broom, roomWidth / 2, spots[1][1]);
    };

    function collect(heap, index) {
      heap.caught = true;
      heap.el.classList.add("caught");
      pan.append(heap.el); // it now travels with the dustpan
      heap.el.style.left = `${36 + (index % 3) * 12}%`;
      heap.el.style.top = `${56 + Math.floor(index / 3) * 14}%`;
      Sound.play("correct");
      glint(box, floor().pan[0], floor().pan[1], 0, 4, 60);
      const caught = heaps.filter((h) => h.caught).length;
      report((caught / heaps.length) * 0.8);
      if (caught === heaps.length) {
        emptying = true;
        surface.remove();
        broom.remove();
        bin.classList.add("show");
        pan.classList.add("ready");
        say("Drag the dustpan to the wet waste bin!");
      }
    }

    drag(surface, toRoom, {
      move(point, last) {
        broom.classList.remove("waiting");
        place(broom, point.x, point.y);
        broom.style.rotate = `${clamp((point.x - last.x) * 0.8, -22, 22)}deg`;
        const dx = point.x - last.x, dy = point.y - last.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 2) return;
        rubbing(distance);
        const { reach, area: [left, right, top, bottom], pan: [px, py], catch: capture } = floor();
        heaps.forEach((heap, index) => {
          if (heap.caught) return;
          // How close the whole stroke came, so a quick swipe cannot jump over a heap.
          const along = clamp(((heap.x - last.x) * dx + (heap.y - last.y) * dy) / (distance * distance), 0, 1);
          if (Math.hypot(heap.x - last.x - along * dx, heap.y - last.y - along * dy) > reach) return;
          // The heap is nudged along, so it takes a few strokes to reach the dustpan.
          const push = (Math.min(distance, 170) / distance) * 0.55;
          heap.x = clamp(heap.x + dx * push, left, right);
          heap.y = clamp(heap.y + dy * push * 0.7, top, bottom);
          place(heap.el, heap.x, heap.y);
          if (Math.hypot(heap.x - px, heap.y - py) < capture) collect(heap, index);
        });
      },
    });

    drag(pan, toRoom, {
      start() {
        if (emptying) pan.classList.add("held");
      },
      move(point) {
        if (emptying && pan.classList.contains("held")) place(pan, point.x, point.y);
      },
      end(point) {
        if (!pan.classList.contains("held")) return;
        pan.classList.remove("held");
        const [bx, by] = floor().bin;
        if (Math.hypot(point.x - bx, point.y - by) > 170) return place(pan, ...floor().pan);
        emptying = false;
        place(pan, bx + 60, by - (wide ? 110 : 170));
        pan.classList.add("tip");
        Sound.play("swish");
        later(900, () => {
          glint(box, bx, by - 60, 0, 10, 90);
          report(1);
        });
      },
    });
  }

  // ---- Wash the dishes ----

  const DISHES = [["plate", 400], ["bowl", 340], ["tumbler", 250], ["pan", 470]];
  const RACK = [[790, 505], [862, 535], [925, 500], [915, 580]];
  const SCRUB = 1800; // how far the sponge must travel over a dish, in grid units

  function dishes() {
    const view = closeup("sink");
    const sponge = picture("sponge", "sponge waiting", view);
    place(sponge, 250, 820, 1024);
    let index = 0, dish, scrubbed, foams, busy;

    function nextDish() {
      const [name, width] = DISHES[index];
      dish = picture(`${name}-dirty`, "dish arriving", view);
      dish.style.width = `${(width / 1024) * 100}%`;
      place(dish, 440, 670, 1024);
      scrubbed = 0;
      foams = [];
      busy = false;
      view.append(sponge); // stays above the dishes
      say(`Scrub the ${name} with the sponge! (${index + 1} of ${DISHES.length})`);
      later(60, () => dish.classList.remove("arriving"));
    }

    function rinse() {
      busy = true;
      const [name] = DISHES[index];
      const washing = dish, bubbles = foams, slot = RACK[index];
      say("Rinsing under the tap...");
      washing.classList.add("rinsing");
      place(washing, 500, 620, 1024);
      bubbles.forEach((foam) => place(foam, 500 + (Math.random() - 0.5) * 120, 660, 1024));
      Sound.play("swish");
      later(450, () => {
        Sound.play("swish");
        bubbles.forEach((foam) => foam.classList.add("gone"));
        washing.src = art(`${name}-clean`);
        glint(view, 500, 620, 1024, 9, 150);
        Sound.play("correct");
      });
      later(1150, () => {
        washing.classList.add("racked");
        place(washing, slot[0], slot[1], 1024);
        bubbles.forEach((foam) => foam.remove());
        index++;
        report(index / DISHES.length);
      });
      later(1750, () => {
        if (index < DISHES.length) nextDish();
      });
    }

    drag(view, view.toGrid, {
      move(point, last) {
        if (busy) return;
        sponge.classList.remove("waiting");
        place(sponge, point.x, point.y, 1024);
        if (Math.hypot(point.x - 440, point.y - 670) > 260) return;
        const distance = Math.hypot(point.x - last.x, point.y - last.y);
        scrubbed += distance;
        rubbing(distance / 2);
        if (foams.length < 12 && scrubbed > foams.length * (SCRUB / 12)) {
          const foam = picture("foam", "foam", view);
          foam.style.width = `${11 + Math.random() * 9}%`;
          place(foam, clamp(point.x, 300, 580) + (Math.random() - 0.5) * 90,
            clamp(point.y, 580, 760) + (Math.random() - 0.5) * 60, 1024);
          foams.push(foam);
          view.append(sponge);
        }
        report((index + Math.min(1, scrubbed / SCRUB) * 0.8) / DISHES.length);
        if (scrubbed >= SCRUB) rinse();
      },
    });
    nextDish();
  }

  // ---- Make the bed ----

  // Listed from the bottom layer to the top one. Sizes are widths on the 1024 grid.
  const BEDDING = [
    { kind: "blanket", messy: "blanket-messy", neat: "blanket-neat", from: [165, 690, -16], size: [290, 352] },
    { kind: "pillow", messy: "pillow-messy-1", neat: "pillow-neat-1", from: [858, 300, 28], size: [175, 168] },
    { kind: "pillow", messy: "pillow-messy-2", neat: "pillow-neat-2", from: [160, 255, -30], size: [175, 168] },
    { kind: "teddy", messy: "teddy", neat: "teddy", from: [860, 705, 24], size: [190, 170] },
  ];
  const SPOTS = [
    { kind: "blanket", at: [513, 558] },
    { kind: "pillow", at: [427, 310] },
    { kind: "pillow", at: [600, 310] },
    { kind: "teddy", at: [513, 440] },
  ];

  function bed() {
    const view = closeup("bed-bare");
    const guides = SPOTS.map((spot) => {
      const guide = add("div", `guide-spot ${spot.kind}`, view);
      place(guide, spot.at[0], spot.at[1], 1024);
      return guide;
    });
    const filled = new Set();

    BEDDING.forEach((piece, layer) => {
      const el = picture(piece.messy, `bedding ${piece.kind}`, view);
      const [homeX, homeY, turn] = piece.from;
      const rest = () => {
        el.style.rotate = `${turn}deg`;
        place(el, homeX, homeY, 1024);
      };
      el.style.width = `${(piece.size[0] / 1024) * 100}%`;
      el.style.zIndex = layer + 1;
      rest();
      drag(el, view.toGrid, {
        start() {
          if (el.classList.contains("placed")) return;
          Sound.play("tap");
          el.classList.add("held");
          el.style.rotate = "0deg";
        },
        move(point) {
          if (el.classList.contains("held")) place(el, point.x, point.y, 1024);
        },
        end(point) {
          if (!el.classList.contains("held")) return;
          el.classList.remove("held");
          const index = SPOTS.findIndex((spot, i) => spot.kind === piece.kind && !filled.has(i) &&
            Math.hypot(point.x - spot.at[0], point.y - spot.at[1]) < 170);
          if (index < 0) return rest();
          filled.add(index);
          guides[index].remove();
          el.classList.add("placed");
          el.src = art(piece.neat);
          el.style.width = `${piece.size[1] / 10.24}%`;
          place(el, SPOTS[index].at[0], SPOTS[index].at[1], 1024);
          glint(view, ...SPOTS[index].at, 1024);
          Sound.play("correct");
          report(filled.size / BEDDING.length);
        },
      });
    });
    say("Put the blanket, pillows and teddy on the bed!");
  }

  // ---- Arrange the books ----

  const HEIGHTS = [250, 305, 360, 415, 470, 525]; // shortest to tallest, on the grid
  const SHAPES = [101 / 403, 129 / 470, 124 / 510, 132 / 537, 116 / 605, 140 / 684]; // width / height
  const SHELF = 748; // where the books stand
  const slotX = (slot) => 182 + slot * 132;

  function books() {
    const view = closeup("bookshelf");
    // Shuffle until no book starts in its own place.
    let order;
    do {
      order = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
    } while (order.some((book, slot) => book === slot));

    const shelf = order.map((book, slot) => {
      const el = picture(`book-${book + 1}`, "book", view);
      el.dataset.rank = book;
      el.style.height = `${HEIGHTS[book] / 10.24}%`;
      el.style.width = `${(HEIGHTS[book] * SHAPES[book]) / 10.24}%`;
      return el;
    });

    function stand(el, slot) {
      const rank = Number(el.dataset.rank);
      place(el, slotX(slot), SHELF - HEIGHTS[rank] / 2, 1024);
      el.classList.toggle("right", rank === slot);
    }
    shelf.forEach(stand);
    add("div", "arrow", view).textContent = "Short → Tall";

    shelf.slice().forEach((el) => {
      drag(el, view.toGrid, {
        start() {
          Sound.play("tap");
          el.classList.add("held");
        },
        move(point) {
          place(el, point.x, point.y, 1024);
        },
        end(point) {
          el.classList.remove("held");
          const from = shelf.indexOf(el);
          const to = clamp(Math.round((point.x - slotX(0)) / 132), 0, 5);
          if (to !== from) {
            [shelf[from], shelf[to]] = [shelf[to], shelf[from]];
            stand(shelf[from], from);
          }
          stand(el, to);
          const right = shelf.filter((book, slot) => Number(book.dataset.rank) === slot).length;
          if (to !== from && el.classList.contains("right")) {
            Sound.play("correct");
            glint(view, slotX(to), SHELF - HEIGHTS[to], 1024, 5, 60);
          }
          report(right / shelf.length);
        },
      });
    });
    say("Drag the books into order: shortest to tallest!");
  }

  // ---- Wipe the mirror ----

  const GLASS = 600; // the size of the fog drawing
  const CELL = 20;   // the glass is ticked off in squares as it is wiped
  const BRUSH = 65;

  function mirror() {
    const view = closeup("mirror");
    const glass = add("div", "glass", view);
    picture("reflection", "", glass);
    const canvas = add("canvas", "", glass);
    const cloth = picture("cloth", "cloth waiting", view);
    place(cloth, 512, 780, 1024);
    canvas.width = canvas.height = GLASS;
    const fog = canvas.getContext("2d");
    const steam = new Image();
    steam.onload = () => {
      fog.drawImage(steam, 0, 0, GLASS, GLASS);
      fog.globalCompositeOperation = "destination-out";
    };
    steam.src = art("fog");
    fog.lineCap = "round";
    fog.lineWidth = BRUSH * 2;

    // The squares of the round glass that are still misty.
    const misty = [];
    for (let y = CELL / 2; y < GLASS; y += CELL) {
      for (let x = CELL / 2; x < GLASS; x += CELL) {
        if (Math.hypot(x - GLASS / 2, y - GLASS / 2) < GLASS / 2) misty.push({ x, y });
      }
    }
    const total = misty.length;

    const toGlass = (event) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * GLASS,
        y: ((event.clientY - rect.top) / rect.height) * GLASS,
      };
    };

    function wipe(point, last) {
      if (!steam.complete) return;
      fog.beginPath();
      fog.moveTo(last.x, last.y);
      fog.lineTo(point.x + 0.1, point.y);
      fog.stroke();
      // The glass covers the square from 122 to 902 on the picture's grid.
      cloth.classList.remove("waiting");
      place(cloth, 122 + (point.x / GLASS) * 780, 121 + (point.y / GLASS) * 780, 1024);
      rubbing(Math.hypot(point.x - last.x, point.y - last.y));
      const dx = point.x - last.x, dy = point.y - last.y;
      for (let i = misty.length - 1; i >= 0; i--) {
        const cell = misty[i];
        const along = clamp(((cell.x - last.x) * dx + (cell.y - last.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
        if (Math.hypot(cell.x - last.x - along * dx, cell.y - last.y - along * dy) < BRUSH) misty.splice(i, 1);
      }
      // Most of the glass is enough; the last specks clear by themselves.
      const share = (1 - misty.length / total) / 0.92;
      if (share >= 1) {
        canvas.classList.add("gone");
        cloth.remove();
        glint(view, 512, 512, 1024, 14, 320);
      }
      report(share);
    }

    drag(canvas, toGlass, { start: (point) => wipe(point, point), move: wipe });
    say("Wipe the steam off the mirror!");
  }

  const KINDS = { sweep, dishes, bed, books, mirror };

  /** Starts a chore. progress(share) follows it and done() ends it. */
  function start(name, { progress, done }) {
    stop();
    box = $("chore");
    box.className = `show ${name}`;
    job = { progress, done, finished: false, layout: null };
    job.hint = add("p", "hint");
    KINDS[name]();
    job.layout?.();
  }

  function layout() {
    job?.layout?.();
  }

  function stop() {
    job = null;
    if (!box) return;
    box.replaceChildren();
    box.className = "";
  }

  return { start, layout, stop };
})();
