function dma() {
  const src=Array.from({length:16},(_,i)=>(17*i+35)&255);
  const init=(from=2,to=6,length=4)=>({from,to,length,src:[...src],dst:Array(16).fill(0),i:0,phase:'Idle',data:0,ready:true,cycles:0,writes:0,log:[]});
  function start(s) {if(s.phase==='Idle') s.phase=s.length?'Read':'Done';}
  function tick(s) {
    if(!['Read','Write'].includes(s.phase)) return;
    s.cycles++;
    if(!s.ready) {s.log=['Wait · '+s.phase,...s.log].slice(0,5); return;}
    if(s.phase==='Read') {
      s.data=s.src[s.from+s.i];s.log=['Read source ['+(s.from+s.i)+']',...s.log].slice(0,5);s.phase='Write';
    } else {
      s.dst[s.to+s.i]=s.data; s.writes++;s.log=['Write destination ['+(s.to+s.i)+']',...s.log].slice(0,5);
      s.i++;s.phase=s.i===s.length?'Done':'Read';
    }
  }
  return {init,start,tick};
}
const m=dma();
const repeat=(n,fn)=>{for(let i=0;i<n;i++) fn(i);};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const hex=n=>n.toString(16).toUpperCase().padStart(2,'0');
const bin=(n,w)=>n.toString(2).padStart(w,'0');

function runScenario(which){let s=m.init(),pass=false,actual='';const ticks=n=>repeat(n,()=>m.tick(s));
    s=m.init(2,6,which===1?0:4);m.start(s);let stable=true;
    if(which===2) {ticks(1);s.ready=false;const old=[s.i,s.data,s.phase,s.writes];ticks(3);stable=equal(old,[s.i,s.data,s.phase,s.writes]);s.ready=true;}
    ticks(32);const expect=Array(16).fill(0);if(which!==1) expect.splice(6,4,...s.src.slice(2,6));
    pass=stable&&equal(expect,s.dst)&&s.writes===s.length&&s.phase==='Done';actual=s.writes+' writes · '+s.cycles+' bus cycles';
return {s,pass,actual};}
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(label,action,kind='',disabled=false)=>'<button data-act="'+esc(action)+'" class="'+kind+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>';
const num=(label,key,value,min,max)=>'<label class="field">'+label+'<input type="number" data-field="'+key+'" min="'+min+'" max="'+max+'" step="1" value="'+value+'"></label>';
const select=(label,key,values,current)=>'<label class="field">'+label+'<select data-field="'+key+'">'+values.map(([v,l])=>'<option value="'+v+'" '+(String(v)===String(current)?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>';
const group=(...parts)=>'<div class="group">'+parts.join('')+'</div>';
const hint=t=>'<p class="hint">'+esc(t)+'</p>';
const tags=a=>'<div class="tags">'+a.map(t=>'<span class="tag">'+esc(t)+'</span>').join('')+'</div>';
const svg=(w,h,label,body,cls='svgplot')=>'<svg class="'+cls+'" role="img" aria-label="'+esc(label)+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>';
const line=(x,y,a,b,col='var(--accent)',sw=2,extra='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+b+'" stroke="'+col+'" stroke-width="'+sw+'" '+extra+'/>';
const dot=(x,y,r,col)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+col+'"/>';
const label=(x,y,t,size=12,col='var(--dark)')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Consolas,monospace" font-size="'+size+'" fill="'+col+'">'+esc(t)+'</text>';
const pathline=(pts,color,width=3)=>'<polyline fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linejoin="round" points="'+pts.join(' ')+'"/>';
const kicker=t=>`<span class="eyebrow">${esc(t)}</span>`;
const metric=(k,v)=>`<div class="metric"><small>${esc(k)}</small><output>${esc(v)}</output></div>`;
const btns=(...a)=>`<div class="buttons">${a.join('')}</div>`;
const note=t=>`<p class="note">${esc(t)}</p>`;
const fmt=(n)=>String(n).padStart(2,'0');
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const info=(tag,title,description)=>`<div class="copy">${kicker(tag)}<h1>${title}</h1>${note(description)}</div>`;
const gridLines=(w,h,nx,ny,color)=>seq(nx+1,i=>line(w*i/nx,0,w*i/nx,h,color,1))+seq(ny+1,i=>line(0,h*i/ny,w,h*i/ny,color,1));
function dmaPage(s){
 const bank=(title,arr,start,src)=>`<section class="bank"><div class="banktop">${kicker(src?'Read bank':'Write bank')}<h2>${title}</h2></div><div class="bank-grid">${arr.map((v,i)=>`<div class="${i>=start&&i<start+s.length?'range':''} ${s.i<s.length&&i===start+s.i?'pointer':''}"><small>${hex(i)}</small><b>${hex(v)}</b></div>`).join('')}</div></section>`;
 return `<div class="dma-stage">${info('Memory transfer','Byte-copy engine','Set the descriptor, then follow each byte from its source address through the bus to its destination.')}<div class="descriptor">${kicker('Transfer descriptor')}${num('Source offset','from',s.from,0,15)}${num('Destination offset','to',s.to,0,15)}${num('Byte count','length',s.length,0,Math.min(16-s.from,16-s.to))}</div><div class="bus-route">${bank('Source',s.src,s.from,true)}<div class="latch">${kicker('Data latch')}<div><span>→</span><strong>${['Idle','Read'].includes(s.phase)&&!s.cycles?'––':hex(s.data)}</strong><span>→</span></div><small>${s.phase} / ${s.ready?'ready':'wait'}</small></div>${bank('Destination',s.dst,s.to,false)}</div><div class="dma-run">${btns(btn('Start','start','primary',s.phase!=='Idle'),btn('Step bus','step','',!['Read','Write'].includes(s.phase)),btn('Finish copy','finish','',s.phase==='Done'||!s.ready),btn(s.ready?'Insert wait':'Release wait','ready'))}<span>${s.writes}/${s.length} written · ${s.cycles} cycles</span></div><div class="dma-log">${s.log.length?s.log.map(esc).join(' &nbsp; / &nbsp; '):'Bus idle · separate 16-byte memory banks'}</div></div>`;
}
const $=id=>document.getElementById(id);
const cases=[["Four-byte copy","Copy source 02–05 to destination 06–09"],["Zero length","Complete immediately with zero writes"],["Three wait states","Hold the write transaction for three cycles"]];
let u={s:m.init(),chosen:-1,result:'',pulses:0,word:0};


function clearResult(){u.chosen=-1;u.result='';}
function draw(){
  $('lab').innerHTML=dmaPage(u.s,m,u);
  $('result').textContent=u.result;
  $('cases').innerHTML=cases.map(([name,goal],i)=>'<button class="case" data-case="'+i+'"><b>'+esc(name)+'</b><span>'+esc(goal)+'</span></button>').join('');
}
$('reset').onclick=()=>{u.s=m.init();u.pulses=0;u.word=0;clearResult();draw();};
$('cases').onclick=e=>{const b=e.target.closest('[data-case]');if(!b)return;
  const id=+b.dataset.case, r=runScenario(id);u.s=r.s;u.pulses=0;u.word=u.s.prev??0;u.chosen=id;
  u.result=(r.pass?'Passed':'Failed')+' · '+r.actual;draw();$('testpop').hidePopover();$('testmenu').focus();};
$('all').onclick=()=>{$('dlgTitle').textContent='All 10 demos';$('dlgBody').innerHTML="<nav class=\"catalog\"><a href=\"https://thinh-2149.github.io/matrix-keypad-scanner/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/matrix-keypad-scanner/preview.jpg\" alt=\"\"><span>Matrix Keypad Scanner</span></a><a href=\"https://thinh-2149.github.io/quadrature-decoder/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/quadrature-decoder/preview.jpg\" alt=\"\"><span>Quadrature Dial Decoder</span></a><a href=\"https://thinh-2149.github.io/four-lane-sorter/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/four-lane-sorter/preview.jpg\" alt=\"\"><span>Four-Lane Sorting Network</span></a><a href=\"https://thinh-2149.github.io/integer-square-root/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/integer-square-root/preview.jpg\" alt=\"\"><span>Integer Square Root</span></a><a href=\"https://thinh-2149.github.io/run-length-encoder/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/run-length-encoder/preview.jpg\" alt=\"\"><span>Run-Length Stream Encoder</span></a><a href=\"https://thinh-2149.github.io/dds-wave-generator/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/dds-wave-generator/preview.jpg\" alt=\"\"><span>Digital Waveform Synthesizer</span></a><a href=\"https://thinh-2149.github.io/sram-self-test/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/sram-self-test/preview.jpg\" alt=\"\"><span>SRAM Self-Test Controller</span></a><a href=\"https://thinh-2149.github.io/interrupt-controller/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/interrupt-controller/preview.jpg\" alt=\"\"><span>Priority Interrupt Controller</span></a><a href=\"https://thinh-2149.github.io/byte-copy-dma/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/byte-copy-dma/preview.jpg\" alt=\"\"><span>Byte-Copy DMA Engine</span></a><a href=\"https://thinh-2149.github.io/triggered-logic-analyzer/\"><img loading=\"lazy\" src=\"https://thinh-2149.github.io/triggered-logic-analyzer/preview.jpg\" alt=\"\"><span>Triggered Logic Analyzer</span></a></nav>";$('dialog').showModal();};
$('close').onclick=()=>$('dialog').close();
$('prev').onclick=()=>location.assign('https://thinh-2149.github.io/interrupt-controller/');
$('next').onclick=()=>location.assign('https://thinh-2149.github.io/triggered-logic-analyzer/');
function act(action){const s=u.s,[what,arg]=action.split(':');clearResult();
if(what==='ready')s.ready=!s.ready;else if(what==='start')m.start(s);
      else if(what==='finish'){m.start(s);repeat(32,()=>m.tick(s));}else m.tick(s);
  draw();
}
function change(key,value){const s=u.s;clearResult();
{
      const from=key==='from'?value:s.from,to=key==='to'?value:s.to;
      u.s=m.init(from,to,Math.min(key==='length'?value:s.length,16-from,16-to));}
  draw();
}
$('lab').onclick=e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;act(a);if(e.detail===0)$('lab').querySelector('[data-act="'+CSS.escape(a)+'"]')?.focus({preventScroll:true});};

$('lab').onchange=e=>{
  const t=e.target;if(!t.dataset.field)return;
  const v=t.tagName==='INPUT'?Math.max(+t.min,Math.min(+t.max,Math.trunc(Number(t.value)||0))):Number(t.value);
  change(t.dataset.field,v);
};


draw();
const samplePanel=document.querySelector('.record');
let recording;
function showSamples(){
    if(!recording)return;
    const first=document.querySelector('#first-cycle');
    const offset=Math.min(recording.rows.length-1,Math.max(0,Math.floor(Number(first.value)||1)-1));
    first.value=offset+1;
    const rows=recording.rows.slice(offset,offset+16);
    document.querySelector('#recorded').innerHTML='<table><thead><tr>'+recording.signals.map(s=>'<th>'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
    document.querySelector('#trace-status').textContent=`Icarus Verilog · cycles ${offset+1}–${offset+rows.length} of ${recording.rows.length}. Port values are hexadecimal.`;
}
samplePanel.addEventListener('toggle',async()=>{
    if(!samplePanel.open || recording)return;
    try{
        const revision=document.querySelector('meta[name="revision"]').content;
        const response=await fetch('samples.json?v='+encodeURIComponent(revision));
        if(!response.ok)throw Error('HTTP '+response.status);
        const data=await response.json();
        if(data.revision!==revision || !data.rows.length)throw Error('Trace revision unavailable');
        recording=data;
        document.querySelector('#first-cycle').max=recording.rows.length;
        showSamples();
    }catch(error){document.querySelector('#trace-status').textContent='Trace unavailable. Close and reopen to retry.';}
});
document.querySelector('#first-cycle').addEventListener('change',showSamples);
