import { Notice, setIcon } from "obsidian";
import { isMobilePlatform } from "../../utils/platform.js";
import { WaveHistory, METER_BARS, METER_INTERVAL_MS } from "./dictation-meter.js";

const label = {
  ru: { starting: "Подготовка…", recording: "Запись", stopping: "Завершение…", stop: "Остановить диктовку", preview: "Проверка панели" },
  en: { starting: "Preparing…", recording: "Recording", stopping: "Finishing…", stop: "Stop dictation", preview: "Panel test" },
  fa: { starting: "آماده‌سازی…", recording: "ضبط", stopping: "در حال پایان…", stop: "توقف ضبط", preview: "آزمایش نوار" },
};

export class DictationIndicator {
  constructor(app, onStop) {
    this.app = app;
    this.onStop = onStop;
    this.history = new WaveHistory();
    this.state = "idle";
    this.timer = null;
    this.notice = null;
    this.editorContent = null;
    this.previewTimer = null;
    this.el = null;
    this.bars = [];
  }

  setEditor(editor, view) {
    this.editorContent = view?.contentEl || editor?.cm?.dom?.closest?.(".view-content") || null;
  }

  getEditorContent() {
    if (this.editorContent?.isConnected) return this.editorContent;
    const active = this.app?.workspace?.activeLeaf?.view;
    return active?.contentEl?.isConnected ? active.contentEl : null;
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
    this.el = el;
    if (isMobilePlatform()) {
      // The native Android keyboard can cover fixed-position WebView elements without
      // reporting usable geometry. Insert into the actual note leaf instead.
      el.classList.add("is-editor-indicator");
      const content = this.getEditorContent();
      const host = content?.parentElement;
      if (host) {
        host.insertBefore(el, content);
      } else {
        this.mountNotice();
      }
    } else {
      document.body.appendChild(el);
    }
  }

  mountNotice() {
    if (!this.el || this.notice) return;
    this.el.classList.add("is-notice-indicator");
    const frag = document.createDocumentFragment();
    frag.appendChild(this.el);
    this.notice = new Notice(frag, 0);
  }

  ensureVisible() {
    if (!isMobilePlatform() || !this.el || this.notice) return;
    const rect = this.el.getBoundingClientRect();
    const vv = window.visualViewport;
    const visibleTop = vv?.offsetTop || 0;
    const visibleBottom = visibleTop + (vv?.height || window.innerHeight || 0);
    // If the note leaf was removed or the layout hid the indicator, use Obsidian's
    // own notification host. Never depend on guessed keyboard height.
    if (!this.el.isConnected || rect.height < 12 || rect.width < 40 ||
        rect.bottom <= visibleTop || rect.top >= visibleBottom) {
      this.mountNotice();
    }
  }

  preview(language = "ru") {
    if (this.state !== "idle" && this.state !== "preview") return false;
    this.setState("preview", language);
    if (this.previewTimer !== null) window.clearTimeout(this.previewTimer);
    this.previewTimer = window.setTimeout(() => {
      if (this.state === "preview") this.dispose();
    }, 5000);
    return true;
  }

  setState(state, language = "ru") {
    if (state === "idle") { this.dispose(); return; }
    const previous = this.state;
    if (this.previewTimer !== null && state !== "preview") {
      window.clearTimeout(this.previewTimer);
      this.previewTimer = null;
    }
    this.state = state;
    this.mount();
    this.el.dataset.state = state;
    const t = label[language] || label.en;
    if (this.status.textContent !== t[state]) this.status.textContent = t[state];
    this.el.setAttribute("aria-label", t[state]);
    this.stopBtn.title = t.stop;
    this.stopBtn.setAttribute("aria-label", t.stop);
    this.stopBtn.disabled = state !== "recording";
    this.stopBtn.hidden = state === "preview";
    this.ensureVisible();
    if (state === "recording" && previous !== "recording") {
      this.history.reset();
      this.setDuration(0);
      this.render();
      let frames = 0;
      this.timer = window.setInterval(() => {
        this.render(this.history.advance());
        // Re-anchor if Obsidian replaces the active leaf.
        if (++frames % 8 === 0) this.ensureVisible();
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
    if (this.previewTimer !== null) window.clearTimeout(this.previewTimer);
    this.previewTimer = null;
    this.notice?.hide();
    this.notice = null;
    this.el?.remove();
    this.el = null;
    this.bars = [];
    this.status = this.wave = this.clock = this.stopBtn = null;
    this.history.reset();
  }
}
