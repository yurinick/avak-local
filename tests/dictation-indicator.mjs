// Test the real indicator in a minimal DOM/viewport test double.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { WaveHistory, METER_BARS, METER_INTERVAL_MS } from "../src/ui/recorder/dictation-meter.js";
class Element {
  constructor() {
    this.children=[]; this.dataset={}; this.classList={add:()=>{}}; this.attributes={};
    this.style={setProperty:(name,value)=>{this.style[name]=value;}};
    this.events={}; this.isConnected=true; this.rect={top:100,bottom:144,height:44,width:320};
  }
  setAttribute(n,v){this.attributes[n]=v;}
  appendChild(el){this.children.push(el);el.parentElement=this;}
  append(...els){els.forEach(el=>this.appendChild(el));}
  insertBefore(el, before){this.children.splice(this.children.indexOf(before),0,el);el.parentElement=this;}
  addEventListener(n,fn){this.events[n]=fn;}
  getBoundingClientRect(){return this.rect;}
  remove(){this.removed=true;this.isConnected=false;if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(e=>e!==this);}
}
const body=new Element(), host=new Element(), content=new Element(); host.appendChild(content);
let callback, timeout, cleared=false, stopCalls=0, indicatorClass, notices=0, hidden=0;
class Notice { constructor(frag,duration){assert.equal(duration,0);notices++;body.appendChild(frag);} hide(){hidden++;} }
const code=readFileSync(new URL("../src/ui/recorder/dictation-indicator.js",import.meta.url),"utf8")
  .replace(/^import .*$/gm,"").replace("export class DictationIndicator", "class DictationIndicator");
vm.runInNewContext(code+"\nexpose(DictationIndicator);",{
  setIcon:()=>{}, Notice, isMobilePlatform:()=>true,WaveHistory,METER_BARS,METER_INTERVAL_MS,
  document:{createElement:()=>new Element(),createDocumentFragment:()=>new Element(),body},
  window:{innerHeight:500,setInterval:fn=>{callback=fn;return 1;},clearInterval:()=>{cleared=true;},
  setTimeout:fn=>{timeout=fn;return 2;},clearTimeout:()=>{}},
  expose:ctor=>{indicatorClass=ctor;}
});
const meter=new indicatorClass({},()=>stopCalls++);
meter.setEditor({}, {contentEl:content});
meter.setState("starting","ru");
assert.equal(meter.status.textContent,"Подготовка…");
assert.equal(meter.stopBtn.disabled,true);
assert.equal(host.children[0],meter.el);
assert.equal(host.children[1],content);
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
assert.equal(meter.el,null); assert.ok(previous.removed);
assert.deepEqual(host.children,[content]);
// No editor: persistent Obsidian notice fallback.
meter.setEditor(null,null);
meter.setState("starting","ru");
assert.equal(notices,1);
meter.setState("idle","ru");
assert.equal(hidden,1);
// Actual editor but obstructed: fallback.
meter.setEditor({}, {contentEl:content});
meter.setState("starting","ru");
meter.el.rect={top:600,bottom:644,height:44,width:320};
meter.ensureVisible();
assert.equal(notices,2);
meter.dispose();
// Preview is labelled distinctly and automatically removed.
meter.setEditor({}, {contentEl:content});
assert.equal(meter.preview("ru"),true);
assert.equal(meter.status.textContent,"Проверка панели");
assert.equal(meter.stopBtn.hidden,true);
timeout();
assert.equal(meter.state,"idle");
console.log("PASS indicator: note-leaf insertion, notice fallback, test preview, real levels, timer, stop and cleanup (mock DOM)");
