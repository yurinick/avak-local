import assert from "node:assert/strict";
import vm from "node:vm";
import { WORKLET_CODE } from "../src/audio/pcm-worklet.js";
import { WaveHistory, rmsToBar, METER_BARS } from "../src/ui/recorder/dictation-meter.js";

assert.equal(rmsToBar(0), 0);
assert.equal(rmsToBar(NaN), 0);
assert.equal(rmsToBar(-0.2), 0);
assert.ok(rmsToBar(0.1) > rmsToBar(0.01));
const history = new WaveHistory();
history.offer(0.1);
history.offer(0.02);
assert.equal(history.advance().at(-1), rmsToBar(0.1));
assert.equal(history.advance().at(-1), 0);
for (let i=0; i<METER_BARS; i++) history.advance();
assert.ok(history.values.every(v=>v===0));

// Run the actual Worklet implementation with a mocked AudioWorklet environment.
let Processor;
const main = [], worker = [];
class FakeWorklet {
  constructor() { this.port = {postMessage: (data) => main.push(data)}; }
}
vm.runInNewContext(WORKLET_CODE, {
  AudioWorkletProcessor: FakeWorklet, Float32Array, sampleRate:48000,
  registerProcessor: (name, ctor) => { Processor = ctor; }
});
const proc = new Processor({processorOptions:{targetRate:16000, chunkSize:512}});
proc.port.onmessage({data:{type:"setDirectPort",port:{postMessage: data=>worker.push(data)},sendToMain:false}});
const process = (v, blocks) => {
  for (let i=0; i<blocks; i++) proc.process([[new Float32Array(128).fill(v)]]);
};
process(0.2, 60);
assert.ok(worker.length > 0, "PCM still reaches recognition worker");
assert.ok(main.length >= 2 && main.every(m=>m.type==="level" && !("pcm" in m)));
assert.ok(main.every(m=>Math.abs(m.rms-0.2)<1e-6));
main.length = 0;
process(0, 60);
assert.ok(main.at(-1).rms === 0);
proc.port.onmessage({data:{type:"setSendToMain",sendToMain:true}});
main.length = 0;
process(0.1, 60);
assert.ok(main.length && main.every(m=>m.type==="pcm"));
assert.ok(main.at(-1).rms > 0);
console.log("PASS actual worklet: direct PCM unchanged, scalar RMS only to UI, silence, normal PCM path and bounded waveform");
