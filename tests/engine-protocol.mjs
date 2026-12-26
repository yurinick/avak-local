// Simulated Worker event ordering: a late audio ACK must not complete stop prematurely.
import assert from 'node:assert/strict';
import {TinyAsrEngine} from '../src/engine/tinyasr-engine.js';
globalThis.window=globalThis;
class MockWorker {
 constructor(){MockWorker.last=this;}
 postMessage(m){if(m.type==='load')setImmediate(()=>this.onmessage({data:{type:'loaded'}}));if(m.type==='start')setImmediate(()=>this.onmessage({data:{type:'started'}}));if(m.type==='stop')setImmediate(()=>{this.onmessage({data:{type:'push_result',ack:true,events:[]}});setTimeout(()=>this.onmessage({data:{type:'stopped',events:[{type:'commit',text:'final'}]}}),20);});}
 terminate(){}
}
globalThis.Worker=MockWorker;
const engine=new TinyAsrEngine();await engine.load(new ArrayBuffer(1),new ArrayBuffer(1),new ArrayBuffer(1),'lid:auto');await engine.startStream('auto');
const events=[];engine.onResult(e=>events.push(e));engine.pushAudioChunk(new Float32Array(480));await engine.stopStream();assert.equal(engine.state,'ready');assert(events.some(e=>e.text==='final'));await engine.dispose();console.log('PASS late push acknowledgement cannot prematurely resolve stop');
