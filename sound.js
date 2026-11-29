// Short tones made by the browser, so the game needs no sound files.
const Sound = (() => {
  const MUTE_KEY = "home-clean-muted";

  // Each note: [pitch in Hz, start in seconds, length in seconds, wave shape]
  const TUNES = {
    tap: [[520, 0, 0.07]],
    correct: [[660, 0, 0.1], [990, 0.09, 0.18]],
    wrong: [[200, 0, 0.18, "square"], [140, 0.16, 0.3, "square"]],
    tick: [[1100, 0, 0.05]],
    bark: [[430, 0, 0.07, "square"], [330, 0.1, 0.1, "square"]],
    yelp: [[880, 0, 0.08], [1250, 0.07, 0.1], [700, 0.17, 0.14]],
    room: [[523, 0.3, 0.14], [659, 0.43, 0.14], [784, 0.56, 0.3]],
    win: [[523, 0.3, 0.14], [659, 0.44, 0.14], [784, 0.58, 0.14], [1047, 0.72, 0.22],
          [784, 0.96, 0.12], [1047, 1.1, 0.55]],
    timeUp: [[392, 0.1, 0.22], [330, 0.34, 0.22], [262, 0.58, 0.5]],
  };

  let context;
  let muted = false;
  // Some browsers block storage.
  try { muted = localStorage.getItem(MUTE_KEY) === "yes"; } catch {}

  /** Browsers only allow sound after a tap or click, so call this from one. */
  function unlock() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    context ??= new AudioContext();
    if (context.state === "suspended") context.resume();
  }

  /** A soft brushing noise, for sweeping and wiping. */
  function swish() {
    const length = 0.16;
    const buffer = context.createBuffer(1, context.sampleRate * length, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / samples.length);
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const volume = context.createGain();
    source.buffer = buffer;
    filter.type = "bandpass";
    filter.frequency.value = 2600;
    volume.gain.value = 0.18;
    source.connect(filter).connect(volume).connect(context.destination);
    source.start();
  }

  function play(name) {
    if (muted || !context) return;
    if (name === "swish") return swish();
    for (const [pitch, start, length, shape = "triangle"] of TUNES[name]) {
      const tone = context.createOscillator();
      const volume = context.createGain();
      const from = context.currentTime + start;
      tone.type = shape;
      tone.frequency.value = pitch;
      // Fade in and out to avoid clicks.
      volume.gain.setValueAtTime(0.0001, from);
      volume.gain.exponentialRampToValueAtTime(shape === "square" ? 0.08 : 0.2, from + 0.015);
      volume.gain.exponentialRampToValueAtTime(0.0001, from + length);
      tone.connect(volume).connect(context.destination);
      tone.start(from);
      tone.stop(from + length);
    }
  }

  /** Says a short word in a high, child-like voice, where the browser can speak. */
  function say(words) {
    const speech = window.speechSynthesis;
    if (muted || !speech) return;
    speech.cancel();
    const line = new SpeechSynthesisUtterance(words);
    line.lang = "en-US";
    line.pitch = 1.7;
    line.rate = 1.1;
    speech.speak(line);
  }

  function toggle() {
    muted = !muted;
    window.speechSynthesis?.cancel();
    try { localStorage.setItem(MUTE_KEY, muted ? "yes" : "no"); } catch {}
  }

  return { unlock, play, say, toggle, isMuted: () => muted };
})();
