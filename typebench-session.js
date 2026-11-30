const lines = ["soft clay", "wet slip", "press a key", "glaze the rim"];
const drillWords = ("soak soap often loft sift lift cloud clasp lake slab day tray wedge weft set fret " +
  "slate slow lime linen drip chip print proof rest fired nest test glass gloss kettle " +
  "keyhole grey honey glow hazy azure frozen dozen thin throw shell wheel ridge grit trim shimmer").split(" ");
const leftKeys = "qwertasdfgzxcvb";
const rows = ["qwertyuiop", "asdfghjkl", "zxcvbnm", [" ", "Backspace"]];
const displayKey = k => k === " " ? "Space" : k === "Backspace" ? "Erase" : k.toUpperCase();
const pairLabel = p => p.toUpperCase().split("").join("–");
const ms = value => Math.round(value) + " ms";

function element(tag, className, copy) {
  const node = document.createElement(tag);
  node.className = "typebench-" + className;
  if (copy != null) node.textContent = copy;
  return node;
}

function button(className, copy) {
  const node = element("button", className, copy);
  node.type = "button";
  return node;
}

// This short, authored rhythm is only shown when the visitor requests an example.
function exampleEvents(line) {
  const gaps = [0, 165, 128, 208, 230, 176, 338, 120, 146];
  let at = 0;
  return Array.from(line, (key, i) => {
    const gap = gaps[i % gaps.length] || 135;
    if (i) at += gap;
    const pair = i && key !== " " && line[i - 1] !== " " ? line.slice(i - 1, i + 1) : "";
    return { at, key, value: line.slice(0, i + 1), gap: pair ? { pair, dt: gap } : null };
  });
}

export function mountTypeSession(container) {
  const life = new AbortController();
  const options = { signal: life.signal };
  const panel = element("div", "session");
  const desk = element("div", "instrument");
  const guide = element("label", "guide");
  const label = element("span", "label", "Type the line");
  const passage = element("span", "passage");
  passage.setAttribute("aria-hidden", "true");
  const input = element("input", "input");
  input.type = "text";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.setAttribute("autocapitalize", "none");
  input.setAttribute("autocorrect", "off");
  input.setAttribute("enterkeyhint", "done");
  input.placeholder = "Type here or tap the keys below";
  guide.append(label, passage, input);

  const keyboard = element("div", "keyboard");
  keyboard.setAttribute("role", "group");
  keyboard.setAttribute("aria-label", "On-screen QWERTY keyboard");
  const keys = new Map();
  for (const row of rows) {
    const rowNode = element("div", "row");
    for (const key of row) {
      const cap = button("key", displayKey(key));
      cap.dataset.key = key;
      cap.tabIndex = -1;
      if (key === " " || key === "Backspace") cap.dataset.side = "utility";
      else cap.dataset.side = leftKeys.includes(key) ? "left" : "right";
      keys.set(key, cap);
      rowNode.append(cap);
    }
    keyboard.append(rowNode);
  }
  const readout = element("div", "readout");
  const readoutText = element("div", "reading");
  const readingLabel = element("span", "read-label", "Longest letter gap");
  const reading = element("strong", "read-value");
  const ribbon = element("div", "ribbon");
  ribbon.setAttribute("aria-hidden", "true");
  readoutText.append(readingLabel, reading);
  readout.append(readoutText, ribbon);
  desk.append(guide, keyboard, readout);

  const details = element("div", "details");
  const message = element("p", "message");
  message.setAttribute("role", "status");
  const tools = element("div", "tools");
  const replay = button("action", "Play example");
  const drill = button("action", "Practise the pair");
  const next = button("action", "New line");
  tools.append(replay, drill, next);
  const intervals = element("details", "intervals");
  const summary = element("summary", "summary", "Letter timings");
  const intervalList = element("ol", "interval-list");
  intervals.append(summary, intervalList);
  details.append(message, tools, intervals);
  panel.append(desk, details);
  container.replaceChildren(panel);

  let lineIndex = 0, line, target, value, events, gaps, previous, lastTime, elapsed;
  let finish = false, playback = false, replayTimer, keyTimer, litKey;
  let chars = [];

  function drawPhrase(text) {
    chars.forEach((node, i) => {
      const nextState = i === text.length ? "next" : i >= text.length ? "" : text[i] === line[i] ? "hit" : "miss";
      if (node.dataset.state !== nextState) node.dataset.state = nextState;
    });
  }

  function showGaps(list) {
    const longest = list.reduce((best, item) => !best || item.dt > best.dt ? item : best, null);
    reading.textContent = longest ? pairLabel(longest.pair) + "  " + ms(longest.dt) : "—";
    ribbon.replaceChildren(...list.map(item => {
      const bar = element("i", "beat");
      bar.style.setProperty("--height", (12 + 88 * item.dt / Math.max(1, longest.dt)).toFixed(1) + "%");
      if (item === longest) bar.dataset.longest = "";
      return bar;
    }));
    intervalList.replaceChildren(...list.map(item => {
      const row = element("li", "interval");
      row.append(element("span", "pair", pairLabel(item.pair)), element("span", "time", ms(item.dt)));
      return row;
    }));
    intervals.hidden = !list.length;
    return longest;
  }

  function clearKey() {
    clearTimeout(keyTimer);
    litKey?.classList.remove("is-down");
    litKey = null;
  }

  function lightKey(key) {
    clearKey();
    litKey = keys.get(key);
    litKey?.classList.add("is-down");
    keyTimer = setTimeout(clearKey, 155);
  }

  function showControls() {
    input.readOnly = playback || finish;
    keyboard.setAttribute("aria-disabled", String(input.readOnly));
    replay.textContent = playback ? "Stop replay" : events.length ? "Replay my keys" : "Play example";
    drill.hidden = playback || !finish || !!target || !gaps.some(Boolean);
    if (!drill.hidden) {
      const slow = gaps.filter(Boolean).reduce((a, b) => a.dt >= b.dt ? a : b);
      drill.textContent = "Practise " + pairLabel(slow.pair);
    }
  }

  function baseMessage() {
    if (finish && target) {
      const trials = gaps.filter(item => item?.pair === target.pair).map(item => item.dt).sort((a, b) => a - b);
      if (!trials.length) return "Practice complete. Edits broke the timed pair on this line.";
      const middle = Math.floor(trials.length / 2);
      const median = trials.length % 2 ? trials[middle] : (trials[middle - 1] + trials[middle]) / 2;
      return pairLabel(target.pair) + " took " + ms(target.dt) + " on your first line. Your practice median was " + ms(median) + ".";
    }
    if (finish) return "Line complete. Replay your rhythm or practise the longest letter gap.";
    if (target) return "Look for " + pairLabel(target.pair) + " in the practice line.";
    if ([...value].some((key, i) => line[i] !== key)) return "Use Erase or Backspace to fix the marked letter.";
    return "Each bar measures the time between two consecutive letters in a word.";
  }

  function reset(newLine, practice = null) {
    clearTimeout(replayTimer);
    clearKey();
    line = newLine;
    target = practice;
    value = "";
    events = [];
    gaps = [];
    previous = lastTime = null;
    finish = playback = false;
    elapsed = 0;
    input.value = "";
    input.maxLength = line.length + 6;
    input.setAttribute("aria-label", "Type the line: " + line);
    label.textContent = practice ? "Practise the pair" : "Type the line";
    chars = [...line].map(char => element("span", "glyph", char));
    passage.replaceChildren(...chars);
    intervals.open = false;
    drawPhrase("");
    showGaps([]);
    showControls();
    message.textContent = baseMessage();
  }

  function accept(newValue) {
    if (playback || finish || newValue === value) return;
    let prefix = 0;
    while (prefix < value.length && prefix < newValue.length && value[prefix] === newValue[prefix]) prefix++;
    const now = performance.now();
    if (lastTime !== null) elapsed += Math.max(0, now - lastTime);
    lastTime = now;
    const adding = prefix === value.length && newValue.length === value.length + 1;
    const key = adding ? newValue.at(-1) : newValue.length < value.length ? "Backspace" : "";
    const correctLetter = adding && /^[a-z]$/.test(key) && key === line[prefix];
    const gap = previous && previous.index === prefix - 1 && correctLetter
      ? { pair: line.slice(prefix - 1, prefix + 1), dt: now - previous.time } : null;
    // A replacement, correction or focus break cannot establish a clean interval.
    gaps.length = prefix;
    if (gap) gaps[prefix] = gap;
    previous = correctLetter ? { index: prefix, time: now } : null;
    value = newValue;
    events.push({ at: elapsed, key, value, gap, prefix });
    drawPhrase(value);
    showGaps(gaps.filter(Boolean));
    lightKey(key);
    finish = value === line;
    showControls();
    const note = baseMessage();
    if (note !== message.textContent) message.textContent = note;
  }

  function stopReplay(note = baseMessage()) {
    clearTimeout(replayTimer);
    playback = false;
    clearKey();
    drawPhrase(value);
    showGaps(gaps.filter(Boolean));
    showControls();
    message.textContent = note;
  }

  function play() {
    if (playback) { stopReplay(); return; }
    const sample = !events.length;
    const run = sample ? exampleEvents(line) : events;
    const restored = [];
    playback = true;
    previous = lastTime = null;
    drawPhrase("");
    showGaps([]);
    showControls();
    message.textContent = sample ? "Playing an example rhythm." : "Playing your recorded rhythm.";
    const start = performance.now();
    function step(i) {
      const event = run[i];
      if (event.prefix != null) restored.length = event.prefix;
      if (event.gap) restored[event.value.length - 1] = event.gap;
      drawPhrase(event.value);
      showGaps(restored.filter(Boolean));
      lightKey(event.key);
      replayTimer = i + 1 === run.length
        ? setTimeout(() => stopReplay(sample ? "Example complete. Try the line yourself." : baseMessage()), 450)
        : setTimeout(() => step(i + 1), Math.max(0, start + run[i + 1].at - performance.now()));
    }
    step(0);
  }

  input.addEventListener("input", () => accept(input.value), options);
  input.addEventListener("paste", event => {
    event.preventDefault();
    message.textContent = "Type the line one letter at a time to measure its rhythm.";
  }, options);
  keyboard.addEventListener("click", event => {
    const cap = event.target.closest("button[data-key]");
    if (!cap || input.readOnly) return;
    const key = cap.dataset.key;
    if (key !== "Backspace" && value.length >= input.maxLength) return;
    input.value = key === "Backspace" ? value.slice(0, -1) : value + key;
    accept(input.value);
  }, options);
  replay.addEventListener("click", play, options);
  function resumeTyping(event) {
    if (!event.detail || matchMedia("(pointer: fine)").matches) input.focus({ preventScroll: true });
  }
  next.addEventListener("click", event => {
    lineIndex = (lineIndex + 1) % lines.length;
    reset(lines[lineIndex]);
    resumeTyping(event);
  }, options);
  drill.addEventListener("click", event => {
    const slow = gaps.filter(Boolean).reduce((a, b) => a.dt >= b.dt ? a : b);
    const words = drillWords.filter(word => word.includes(slow.pair) && !line.split(" ").includes(word));
    const practiceLine = words.length ? words.slice(0, 2).join(" ") : slow.pair + " " + slow.pair;
    reset(practiceLine, slow);
    resumeTyping(event);
  }, options);
  function breakTiming() { previous = lastTime = null; }
  function suspend() {
    breakTiming();
    if (playback) stopReplay();
    clearKey();
  }
  panel.addEventListener("focusout", event => {
    if (!panel.contains(event.relatedTarget)) breakTiming();
  }, options);
  window.addEventListener("blur", suspend, options);
  document.addEventListener("visibilitychange", () => { if (document.hidden) suspend(); }, options);
  container.addEventListener("studioleave", suspend, options);
  reset(lines[0]);
  return () => {
    life.abort();
    clearKey();
    clearTimeout(replayTimer);
    panel.remove();
  };
}
