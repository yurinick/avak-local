import assert from "node:assert/strict";
import { SimpleDictation } from "../src/core/simple-dictation.js";
const calls = [], states = [], notices = [];
let callbacks;
const levels=[], elapsed=[];
const r = {
  isRecording: false,
  async start(target, lang, insert, cb, options) {
    calls.push(["start", target, lang, insert, options]);
    callbacks = cb;
    this.isRecording = true;
    cb.onStateChange(true);
  },
  async stop(options) {
    calls.push(["stop", options]);
    this.isRecording = false;
    callbacks.onStateChange(false);
    return { text: "hello" };
  },
  async cancel() { this.isRecording = false; calls.push(["cancel"]); },
};
const d = new SimpleDictation(r, {onState: s => states.push(s), onNotice: m => notices.push(m), onVolume: v=>levels.push(v), onDuration: t=>elapsed.push(t)});
const target = {type:"editor", editor:{}};
assert.equal(await d.toggle(null, "ru"), false);
assert.equal(await d.toggle(target, "ru-en"), true);
assert.equal(d.state, "recording");
callbacks.onVolume(0.12);
callbacks.onVolume(NaN);
callbacks.onDurationTick(1);
assert.deepEqual(levels,[0.12]);
assert.deepEqual(elapsed,[1]);
assert.deepEqual(calls[0],["start",target,"ru-en",true,{recordAudio:false}]);
assert.equal(await d.toggle(null, "ru-en"), true);
assert.deepEqual(calls[1],["stop",{skipAutoSave:true}]);
assert.deepEqual(states,["starting","recording","stopping","idle"]);
callbacks.onVolume(0.5);
callbacks.onDurationTick(2);
assert.deepEqual(levels,[0.12]);
assert.deepEqual(elapsed,[1]);
r.start = async () => { throw new Error("test"); };
assert.equal(await d.toggle(target,"ru"),false);
assert.equal(d.state,"idle");
assert.deepEqual(notices,["test"]);
assert.deepEqual(calls.at(-1),["cancel"]);
let resolve;
r.start = async () => { await new Promise(x => resolve=x); r.isRecording=true; };
const pending=d.toggle(target,"ru");
assert.equal(await d.toggle(target,"ru"),false);
resolve();
await pending;
await d.dispose();
assert.equal(d.state,"idle");
console.log("PASS: direct start/stop, no audio/autosave, startup failure, concurrent taps and disposal");
