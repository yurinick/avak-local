import { setIcon } from "obsidian";
import { attachMobileKeyboardWatcher, getMobileSafeRect, isMobilePlatform } from "../../utils/platform.js";
import { WaveHistory, METER_BARS, METER_INTERVAL_MS } from "./dictation-meter.js";

const label = {
  ru: { starting: "Подготовка…", recording: "Запись", stopping: "Завершение…", stop: "Остановить диктовку" },
  en: { starting: "Preparing…", recording: "Recording", stopping: "Finishing…", stop: "Stop dictation" },
  fa: { starting: "آماده‌سازی…", recording: "ضبط", stopping: "در حال پایان…", stop: "توقف ضبط" },
};

export class DictationIndicator {
  constructor(app, onStop) {
    this.app = app;
    this.onStop = onStop;
    this.history = new WaveHistory();
    this.state = "idle";
    this.timer = null;
    this.watcher = null;
    this.el = null;
    this.bars = [];
  }

  mount() {
    if (this.el) return;
    const el = document.createElement("div");
    el.className = "avak-dictation-indicator";
    el.setAttribute("role", "group");
    el.setAttribute("dir", "ltr");
    // Prevent touch/mouse activation from moving the editing cursor or dismissing the keyboard.
    el.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); });
    el.addEventListener("mousedown", (e) => e.preventDefault());

    const dot = document.createElement("span");
    dot.className = "avak-di-dot";
    dot.setAttribute("aria-hidden", "true");
    this.status = document.createElement("span");
    this.status.className = "avak-di-status";
    this.status.setAttribute("role", "status");
    this.wave = document.createElement("div");
    this.wave.className = "avak-di-wave";
    this.wave.setAttribute("aria-hidden", "true");
    for (let i = 0; i < METER_BARS; i++) {
      const bar = document.createElement("i");
      this.wave.appendChild(bar);
      this.bars.push(bar);
    }
    this.clock = document.createElement("span");
    this.clock.className = "avak-di-clock";
    this.clock.textContent = "0:00";
    this.stopBtn = document.createElement("button");
    this.stopBtn.type = "button";
    this.stopBtn.className = "avak-di-stop";
    setIcon(this.stopBtn, "square");
    this.stopBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (this.state === "recording") this.onStop();
    });
    el.append(dot, this.status, this.wave, this.clock, this.stopBtn);
    document.body.appendChild(el);
    this.el = el;
    if (isMobilePlatform()) {
      el.classList.add("is-mobile-indicator");
      this.watcher = attachMobileKeyboardWatcher(this.app, (bounds) => this.position(bounds));
      this.position(getMobileSafeRect());
    }
  }

  position(bounds) {
    if (!this.el || !bounds) return;
    const height = this.el.offsetHeight || 44;
    const top = Math.max(bounds.safeTop, bounds.safeBottom - height - 6);
    this.el.style.top = `${top}px`;
    this.el.style.left = `${bounds.visLeft + bounds.visW / 2}px`;
    this.el.style.maxWidth = `${Math.max(120, bounds.visW - 16)}px`;
  }

  setState(state, language = "ru") {
    if (state === "idle") { this.dispose(); return; }
    const previous = this.state;
    this.state = state;
    this.mount();
    this.el.dataset.state = state;
    const t = label[language] || label.en;
    if (this.status.textContent !== t[state]) this.status.textContent = t[state];
    this.el.setAttribute("aria-label", t[state]);
    this.stopBtn.title = t.stop;
    this.stopBtn.setAttribute("aria-label", t.stop);
    this.stopBtn.disabled = state !== "recording";
    if (state === "recording" && previous !== "recording") {
      this.history.reset();
      this.render();
      let frames = 0;
      this.timer = window.setInterval(() => {
        this.render(this.history.advance());
        // Occasional geometry refresh, without a layout scan on every audio frame.
        if (++frames % 8 === 0 && isMobilePlatform() && this.el) this.position(getMobileSafeRect());
      }, METER_INTERVAL_MS);
    } else if (state !== "recording" && this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  onVolume(rms) { if (this.state === "recording") this.history.offer(rms); }
  setDuration(seconds) {
    if (!this.clock || !Number.isFinite(seconds)) return;
    const s = Math.max(0, Math.floor(seconds));
    this.clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }
  render(values = this.history.values) {
    this.bars.forEach((bar, i) => { bar.style.setProperty("--avak-level", String(values[i] || 0)); });
  }
  dispose() {
    this.state = "idle";
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    this.watcher?.dispose();
    this.watcher = null;
    this.el?.remove();
    this.el = null;
    this.bars = [];
    this.status = this.wave = this.clock = this.stopBtn = null;
    this.history.reset();
  }
}
