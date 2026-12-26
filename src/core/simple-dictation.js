// The toolbar command deliberately has no floating recorder, modal or audio output.
export class SimpleDictation {
  constructor(recognition, { onState = () => {}, onNotice = () => {}, onVolume = () => {}, onDuration = () => {} } = {}) {
    this.recognition = recognition;
    this.onState = onState;
    this.onNotice = onNotice;
    this.onVolume = onVolume;
    this.onDuration = onDuration;
    this.state = "idle";
    this.pending = null;
  }

  setState(state) {
    this.state = state;
    this.onState(state);
  }

  async toggle(target, language) {
    if (this.state === "starting" || this.state === "stopping") return false;
    if (this.state === "recording") return this.stop();
    if (!target?.editor || this.recognition.isRecording) return false;
    this.setState("starting");
    this.pending = this.start(target, language);
    try { return await this.pending; } finally { this.pending = null; }
  }

  async start(target, language) {
    try {
      await this.recognition.start(target, language, true, {
        onError: (message) => this.onNotice(String(message)),
        onVolume: (rms) => {
          if (this.state === "recording" && Number.isFinite(rms)) this.onVolume(rms);
        },
        onDurationTick: (seconds) => {
          if (this.state === "recording") this.onDuration(seconds);
        },
        onStatus: (status) => {
          if (this.state === "starting") this.onState("starting", status);
        },
        onStateChange: (listening) => {
          // A remote stop may originate outside this controller.
          if (!listening && this.state === "recording") this.setState("idle");
        },
      }, { recordAudio: false });
      if (!this.recognition.isRecording) throw new Error("Microphone did not start");
      this.setState("recording");
      return true;
    } catch (error) {
      // Reset a partially prepared engine or microphone.
      try { await this.recognition.cancel(); } catch { /* ignored */ }
      this.setState("idle");
      this.onNotice(error?.message || String(error));
      return false;
    }
  }

  async stop() {
    if (this.state !== "recording") return false;
    this.setState("stopping");
    try {
      const result = await this.recognition.stop({ skipAutoSave: true });
      return Boolean(result?.text);
    } catch (error) {
      try { await this.recognition.cancel(); } catch { /* ignored */ }
      this.onNotice(error?.message || String(error));
      return false;
    } finally {
      this.setState("idle");
    }
  }

  async dispose() {
    if (this.pending) await this.pending.catch(() => {});
    if (this.state === "recording") await this.stop();
  }
}
