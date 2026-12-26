// Exercise the real indicator in a minimal DOM/viewport test double.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { WaveHistory, METER_BARS, METER_INTERVAL_MS } from "../src/ui/recorder/dictation-meter.js";
class Element {
  constructor() {
    this.children=[]; this.dataset={}; this.classList={add:()=>{}}; this.attributes={};
    this.style={setProperty:(name,value)=>{this.style[name]=value;}};
    this.events={}; this.offsetHeight=44;
  }
  setAttribute(n,v){this.attributes[n]=v;}
  appendChild(el){this.children.push(el);}
  append(...els){this.children.push(...els);}
  addEventListener(n,fn){this.events[n]=fn;}
  remove(){this.removed=true;}
}
const body=new Element();
let callback, cleared=false, watcherDisposed=false, stopCalls=0, indicatorClass;
const bounds={safeTop:52,safeBottom:460,visLeft:0,visW:360};
const code=readFileSync(new URL("../src/ui/recorder/dictation-indicator.js",import.meta.url),"utf8")
  .replace(/^import .*$/gm,"").replace("export class DictationIndicator", "class DictationIndicator");
vm.runInNewContext(code+"\nexpose(DictationIndicator);",{
  setIcon:()=>{}, attachMobileKeyboardWatcher:(app, fn)=>{fn(bounds);return {dispose:()=>{watcherDisposed=true;}};},
  getMobileSafeRect:()=>bounds,isMobilePlatform:()=>true,WaveHistory,METER_BARS,METER_INTERVAL_MS,
  document:{createElement:()=>new Element(),body},
  window:{setInterval:fn=>{callback=fn;return 1;},clearInterval:()=>{cleared=true;}},
  expose:ctor=>{indicatorClass=ctor;}
});
const meter=new indicatorClass({},()=>stopCalls++);
meter.setState("starting","ru");
assert.equal(meter.status.textContent,"Подготовка…");
assert.equal(meter.stopBtn.disabled,true);
assert.equal(meter.el.style.top,"410px");
meter.setState("recording","ru");
assert.equal(meter.status.textContent,"Запись");
assert.equal(meter.stopBtn.disabled,false);
meter.onVolume(0.2);callback();
assert.ok(Number(meter.bars.at(-1).style["--avak-level"])>0);
callback();
assert.equal(meter.bars.at(-1).style["--avak-level"],"0");
meter.setDuration(65);
assert.equal(meter.clock.textContent,"1:05");
meter.stopBtn.events.click({preventDefault(){},stopPropagation(){}});
assert.equal(stopCalls,1);
meter.setState("stopping","ru");
assert.equal(meter.stopBtn.disabled,true);
assert.equal(cleared,true);
const previous=meter.el;
meter.setState("idle","ru");
assert.equal(meter.el,null); assert.ok(previous.removed); assert.ok(watcherDisposed);
console.log("PASS indicator UI: preparation, anchored position, real levels, timer, stop button, cleanup (mock DOM)");
