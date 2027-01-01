// Shared by the study and the reader. No AudioContext or audio fetch until opt-in.
(() => {
  "use strict";
  // Start and length in ms, with quiet pads between individual foley takes.
  const cues = {
    slosh:[[80,672],[832,560],[1472,675],[2227,640]],
    ice:[[2947,204],[3231,385],[3696,412],[4188,423],[4751,631]],
    card:[[5462,282],[5824,417]], page:[[6321,677],[7078,740],[7898,503]],
    seal:[[8481,293],[8854,305]],
    dice:[[9239,256],[9575,232],[9887,230],[10197,210]],
    tick:[[10487,80],[10647,87],[10814,88]],
    lamp:[[10982,100],[11357,101]], chip:[[11162,115],[11538,141]],
    slide:[[11759,280],[12119,280]], roll:[[12479,4188]]
  };
  const levels = {slosh:.30, ice:.36, card:.32, page:.33, seal:.31, dice:.27,
    tick:.32, lamp:.2, chip:.27, slide:.17, roll:.25};
  const pan = {card:-.18, roll:-.56, tick:-.56, slide:.56, chip:.56, lamp:-.52};
  const clamp = (x,a,b) => Math.min(b,Math.max(a,x));

  // Soft, filtered air and a separate field of short impacts on each pane.
  // Render once on demand, then let the audio thread loop it behind the room.
  function rainBuffer(ctx) {
    const hz=24000, n=hz*11;
    const buf=ctx.createBuffer(2,n,hz);
    for(let ch=0;ch<2;ch++){
      const data=buf.getChannelData(ch);
      let low=0, high=0, behindGlass=0;
      for(let i=0;i<n;i++) {
        high+=.32*(2*Math.random()-1-high);
        low+=.028*(high-low);
        behindGlass+=.51*(high-behindGlass);
        data[i]=.18*(behindGlass-low)+.11*low;
      }
      for(let j=0;j<710;j++) {
        const at=Math.floor(Math.random()*n), decay=110+Math.random()*430;
        const damp=Math.exp(-1/decay),speed=.12+Math.random()*.36;
        let energy=.03+.45*Math.random()**4;
        let tap=0;
        for(let k=0;k<decay*4;k++) {
          tap+=speed*(Math.random()*2-1-tap);
          data[(at+k)%n]+=energy*tap*Math.min(k/18,1);
          energy*=damp;
        }
      }
    }
    return buf;
  }

  // High-floor winter air murmur behind thick skyscraper glass (Manhattan).
  // Kept compact (4s @ 16kHz, ~1ms synthesis) and pre-cached on idle to avoid
  // audio-thread underruns on 192kHz devices during scene transitions.
  let cachedSnow, cachedClub;
  function snowBuffer(ctx) {
    if (cachedSnow && cachedSnow.sampleRate === 16000) return cachedSnow;
    const hz=16000, n=hz*4;
    const buf=ctx.createBuffer(2,n,hz);
    for(let ch=0;ch<2;ch++){
      const data=buf.getChannelData(ch);
      let low=0, mid=0, gust=0;
      for(let i=0;i<n;i++){
        const t=i/hz;
        const swell=.60+.32*Math.sin(Math.PI*2*t/4+(ch?1.1:0))+.12*Math.sin(Math.PI*2*t/2);
        const w=2*Math.random()-1;
        low+=.012*(w-low);
        mid+=.058*(low-mid);
        gust+=.0026*(mid-gust);
        data[i]=(.24*(mid-gust)+.11*low)*swell;
      }
      const fade=1600;
      for(let k=0;k<fade;k++){
        const a=k/fade;
        data[k]=data[k]*a+data[n-fade+k]*(1-a);
      }
    }
    cachedSnow=buf;
    return buf;
  }

  // Hushed timber & distant hearth ember warmth (Mayfair club study).
  function clubBuffer(ctx) {
    if (cachedClub && cachedClub.sampleRate === 16000) return cachedClub;
    const hz=16000, n=hz*4;
    const buf=ctx.createBuffer(2,n,hz);
    for(let ch=0;ch<2;ch++){
      const data=buf.getChannelData(ch);
      let warm=0, deep=0;
      for(let i=0;i<n;i++){
        const w=2*Math.random()-1;
        warm+=.032*(w-warm);
        deep+=.006*(warm-deep);
        data[i]=.14*deep+.05*(warm-deep);
      }
      for(let j=0;j<10;j++){
        const at=Math.floor(Math.random()*(n-1200)), decay=65+Math.random()*150;
        const damp=Math.exp(-1/decay);
        let energy=.018+.058*Math.random()**3, lp=0;
        const span=Math.min(1100,Math.floor(decay*3));
        for(let k=0;k<span;k++){
          lp+=.32*(2*Math.random()-1-lp);
          data[at+k]+=energy*lp*Math.min(k/8,1);
          energy*=damp;
        }
      }
      const fade=1600;
      for(let k=0;k<fade;k++){
        const a=k/fade;
        data[k]=data[k]*a+data[n-fade+k]*(1-a);
      }
    }
    cachedClub=buf;
    return buf;
  }

  function attach(button, onIcon, offIcon) {
    if(!button) return;
    const reader=button.id==="readerAudioToggle";
    const title=button.title;
    const Context=window.AudioContext||window.webkitAudioContext;
    let ctx,master,desk,room,rain,snow,club,bank,enabled=false,loading=false;
    let sleepTimer,version=0;
    const voices=new Set(),previous=new Map();
    const active=()=>enabled&&!document.hidden&&!document.prerendering;
    const current=()=>{
      if(reader) return document.documentElement.dataset.ambient;
      if(document.body.dataset.excursion==="nassau") return "rain";
      const sc=document.body.dataset.scene;
      return sc==="tokyo"?"rain":sc==="manhattan"?"snow":sc==="mayfair"?"club":"warm";
    };
    function status() {
      button.setAttribute("aria-pressed",String(enabled));
      button.setAttribute("aria-busy",String(enabled&&loading));
      button.classList.toggle(reader?"is-on":"active",enabled);
      button.innerHTML=enabled?onIcon:offIcon;
      button.title=title;
    }
    function ramp(param,to,seconds) {
      param.cancelScheduledValues(ctx.currentTime);
      param.setTargetAtTime(to,ctx.currentTime,seconds);
    }
    function init() {
      ctx=new Context({latencyHint:"interactive"});
      const guard=ctx.createDynamicsCompressor();
      guard.threshold.value=-13;
      guard.ratio.value=4;
      guard.knee.value=9;
      guard.attack.value=.003;
      guard.release.value=.16;
      guard.connect(ctx.destination);
      master=ctx.createGain();
      master.gain.value=0;
      master.connect(guard);
      bedMix=ctx.createGain();
      bedMix.connect(master);
      desk=ctx.createGain();
      desk.gain.value=reader ? .74 : 1;
      desk.connect(master);
      // Two subdued early reflections. The desk remains in the foreground.
      for(const [lag,amount] of [[.017,.083],[.032,.049]]) {
        const delay=ctx.createDelay(.05),wall=ctx.createBiquadFilter(),send=ctx.createGain();
        delay.delayTime.value=lag;
        wall.frequency.value=3200;
        send.gain.value=amount;
        desk.connect(delay).connect(wall).connect(send).connect(master);
      }
    }
    function bed(buffer,continuous=false) {
      const source=ctx.createBufferSource(),volume=ctx.createGain();
      source.buffer=buffer;
      source.loop=true;
      volume.gain.value=0;
      source.connect(volume).connect(bedMix);
      // Keep the same room recording at the same point on either side
      // of a page turn. Generated weather layers remain independent.
      const offset=continuous ? (Date.now()*.001)%buffer.duration : Math.random()*buffer.duration;
      source.start(0,offset);
      return volume.gain;
    }
    // A short, muffled front followed by several low rolling reflections.
    let thunderTimer;
    function stopThunder() {
      clearTimeout(thunderTimer);
      for(const v of voices)if(v.type==="thunder")end(v);
    }
    function thunder() {
      if(reader||!active()||!ctx||current()!=="rain")return;
      stopThunder();
      thunderTimer=setTimeout(()=>{
        if(!active()||current()!=="rain"||ctx.state!=="running")return;
        const hz=16000, buffer=ctx.createBuffer(1,hz*5,hz);
        const data=buffer.getChannelData(0);
        let air=0, bass=0, floor=0;
        for(let i=0;i<data.length;i++){
          const t=i/hz;
          air+=.17*(Math.random()*2-1-air);
          bass+=.055*(air-bass);
          floor+=.015*(bass-floor);
          const roll=1+.32*Math.sin(8*t)+.19*Math.sin(17*t);
          data[i]=Math.min(1,t*14,5-t)*(.16*air*Math.exp(-5*t)
            +.41*(bass-floor)*roll*Math.exp(-.76*t));
        }
        const source=ctx.createBufferSource(),level=ctx.createGain();
        source.buffer=buffer;
        source.playbackRate.value=.85+Math.random()*.24;
        source.connect(level).connect(master);
        const voice={source,type:"thunder",gain:level.gain};
        voices.add(voice);
        source.onended=()=>{voices.delete(voice);source.disconnect();level.disconnect()};
        source.start();
      },1200+Math.random()*1800);
    }
    // Room switches overlap. Separate the ambience from the foreground foley
    // so a quieter paragraph never muffles a page turn or a physical impact.
    let bedMix, quiet=false;
    function crossfade(param,to) {
      const now=ctx.currentTime;
      if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
      else {
        const current=param.value;
        param.cancelScheduledValues(now);
        param.setValueAtTime(current,now);
      }
      param.linearRampToValueAtTime(to,now+.4);
    }
    function scene() {
      if(!active()||!ctx) return;
      const mode=current();
      if(mode==="rain"&&!rain)rain=bed(rainBuffer(ctx));
      if(mode==="snow"&&!snow)snow=bed(snowBuffer(ctx));
      if(mode==="club"&&!club)club=bed(clubBuffer(ctx));
      if(rain)crossfade(rain,mode==="rain" ? (reader ? .078 : .129) : 0);
      if(snow)crossfade(snow,mode==="snow" ? .074 : 0);
      if(club)crossfade(club,mode==="club" ? .068 : 0);
      if(room)crossfade(room,mode==="pure" ? 0 : (reader ? .015 : mode==="snow" ? .020 : .026));
      if (mode!=="rain") stopThunder();
      crossfade(bedMix.gain,quiet?Math.pow(10,-3/20):1);
    }
    if (reader && "IntersectionObserver" in window) {
      const sections=["sec-1","c1s01","c2s04","c5s04"];
      const chapter=document.body.dataset.epKey;
      const second=document.body.dataset.statKey?.startsWith("b2_");
      const head=second ? document.getElementById(({ep01:sections[1],ep02:sections[2],ep05:sections[3]})[chapter])
                        : chapter==="ep01" && document.getElementById(sections[0]);
      if (head) {
        const visible=new Set();
        const watch=new IntersectionObserver(entries=>{
          for(const e of entries) {
            if(e.isIntersecting)visible.add(e.target); else visible.delete(e.target);
          }
          const next=visible.size>0;
          if(next===quiet)return;
          quiet=next;
          if(bedMix && active())crossfade(bedMix.gain,quiet?Math.pow(10,-3/20):1);
        },{rootMargin:"-25% 0px -30% 0px"});
        for(let el=head;el;el=el.nextElementSibling) {
          if (el!==head && el.matches("h2,h3,.footnotes-box"))break;
          watch.observe(el);
        }
      }
    }
    async function decode(name) {
      const response=await fetch("../assets/study/study-"+name+".mp3");
      if(!response.ok)throw Error("Audio unavailable");
      return ctx.decodeAudioData(await response.arrayBuffer());
    }
    function load() {
      if(loading||bank)return;
      loading=true;
      status();
      decode("foley").then(buffer=>{
        bank=buffer;
        finishTurn();
        if(!reader && ctx) {
          const warmIdle = window.requestIdleCallback || (fn => setTimeout(fn, 120));
          warmIdle(() => { if(ctx){ snowBuffer(ctx); clubBuffer(ctx); } });
        }
      }).catch(()=>{
        enabled=false;
        pause();
        button.title="声音未载入，点按重试";
      }).finally(()=>{
        loading=false;
        button.setAttribute("aria-busy","false");
      });
    }
    let roomLoading=false;
    function loadRoom() {
      if(room||roomLoading||navigator.connection?.saveData)return;
      roomLoading=true;
      decode("room").then(buffer=>{if(active()){room=bed(buffer,true);scene()}})
        .catch(()=>{}).finally(()=>{roomLoading=false});
    }
    function end(voice) {
      if(!voices.delete(voice))return;
      ramp(voice.gain,0,.009);
      voice.source.stop(ctx.currentTime+.045);
    }
    // On fast navigations the old document may be gone before the main
    // fold (about 100 ms). Transfer only an interrupted, still quiet attack.
    // No sound, excerpt or URL parameters are stored.
    const turnKey="dr-paper:"+new URL(".",location.href).pathname;
    const turnRate=1.18;
    let turn;
    function leave() {
      if (turn && enabled && ctx?.state==="running") {
        const heard=Math.round((ctx.currentTime-turn.start)*1000);
        if (heard>=0 && heard<75 && Date.now()-turn.at<500) {
          try {
            sessionStorage.setItem(turnKey,JSON.stringify({to:turn.to,i:turn.i,at:Date.now(),heard}));
          } catch (_) {}
        }
      }
      turn=null;
      pause();
    }
    function finishTurn() {
      // Either the decoded recording or the device may be ready first.
      if (!reader || !active() || !bank || ctx.state!=="running") return;
      let last;
      try {
        last=JSON.parse(sessionStorage.getItem(turnKey));
        if (last) sessionStorage.removeItem(turnKey);
      } catch (_) {return;}
      if (!last || last.to!==location.pathname || !Number.isInteger(last.i) || !cues.page[last.i]) return;
      const age=Date.now()-last.at;
      if (!Number.isInteger(last.heard) || last.heard<0 || last.heard>=75 || !(age>=0 && age<500)) return;
      play({type:"page"},last);
    }
    function play(detail,continuation) {
      if(!active()||!ctx||!bank)return;
      const d=typeof detail==="string"?{type:detail}:detail;
      if(!d||!Object.hasOwn(cues,d.type))return;
      const type=d.type, takes=cues[type];
      if(d.stop||type==="roll"||type==="slosh"){
        for(const v of voices)if(v.type===type)end(v);
      }
      if(d.stop)return;
      if(voices.size>=14)end(voices.values().next().value);
      let i=continuation?.i ?? Math.floor(Math.random()*takes.length);
      if(!continuation && takes.length>1 && previous.get(type)===i) {
        i=(i+1+Math.floor(Math.random()*(takes.length-1)))%takes.length;
      }
      previous.set(type,i);
      const [offset,len]=takes[i], t=ctx.currentTime;
      const heardMs=continuation?.heard ?? 0, heard=heardMs*.001;
      const lead=reader&&type==="page" ? 156+heardMs*turnRate : 0;
      if(lead && d.to && /\/(?:ep\d\d|bookshelf|mizuhara\/index)\.html$/.test(d.to)) {
        turn={to:d.to,i,at:Date.now(),start:t};
      }
      const source=ctx.createBufferSource(),level=ctx.createGain();
      source.buffer=bank;
      source.connect(level);
      if(ctx.createStereoPanner) {
        const position=ctx.createStereoPanner();
        position.pan.value=clamp(d.pan??pan[type]??0,-1,1);
        level.connect(position).connect(desk);
      } else level.connect(desk);
      const volume=clamp(d.gain??1,0,1)*levels[type]*(.935+Math.random()*.065);
      let stopAfter=0;
      if(type==="roll") {
        const time=clamp(d.duration??3,1.5,4.6);
        const rate=Math.min(1.42,len*.001/time);
        source.playbackRate.setValueAtTime(rate*1.14,t);
        source.playbackRate.linearRampToValueAtTime(rate*.72,t+time);
        level.gain.setValueAtTime(0,t);
        level.gain.linearRampToValueAtTime(volume,t+.065);
        level.gain.linearRampToValueAtTime(volume*.67,t+time*.65);
        level.gain.linearRampToValueAtTime(0,t+time);
        stopAfter=time;
      } else if(lead) {
        source.playbackRate.value=turnRate;
        level.gain.setValueAtTime(0,t);
        level.gain.linearRampToValueAtTime(volume,t+.012);
        level.gain.setValueAtTime(volume,t+.143-heard);
        level.gain.linearRampToValueAtTime(0,t+.214-heard);
        stopAfter=.214-heard;
      } else {
        level.gain.value=volume;
        source.playbackRate.value=clamp((d.rate??1)*(.975+Math.random()*.05),.55,1.55);
      }
      const voice={source,type,gain:level.gain};
      voices.add(voice);
      source.onended=()=>{voices.delete(voice);source.disconnect();level.disconnect()};
      source.start(t,(offset+lead)*.001,(len-lead)*.001);
      if(stopAfter)source.stop(t+stopAfter);
    }
    function pause() {
      stopThunder();
      version++;
      status();
      if(!ctx)return;
      for(const v of voices)end(v);
      ramp(master.gain,0,.012);
      clearTimeout(sleepTimer);
      sleepTimer=setTimeout(()=>{ctx.suspend().catch(()=>{})},85);
    }
    function resume() {
      if(!active())return;
      const token=++version;
      clearTimeout(sleepTimer);
      try {
        if(!ctx)init();
        ctx.resume().then(()=>{
          if(token===version)finishTurn();
        },()=>{if(token===version){enabled=false;pause()}});
        status();
        ramp(master.gain,1,.05);
        scene();
        if(!bank)load();
        loadRoom();
      } catch(_) {
        enabled=false;
        pause();
        button.title="浏览器未能启动音频";
      }
    }
    status();
    if(!Context){button.disabled=true;return}
    button.addEventListener("click",()=>{
      enabled=!enabled;
      if (!enabled) turn=null;
      try {
        sessionStorage.setItem("dr-opted-sound",enabled?"1":"0");
        sessionStorage.removeItem(turnKey);
      } catch (_) {}
      if(enabled)resume();
      else pause();
    });
    document.addEventListener("desk-sound",event=>play(event.detail));
    document.addEventListener("visibilitychange",()=>document.hidden?pause():resume());
    window.addEventListener("pagehide",leave);
    // Chrome may fire pageshow while a prepared document still has the
    // previous tab state. Start the mixer only with the current opt-in.
    function restoreSound() {
      if (document.prerendering) return;
      try {
        const opt=sessionStorage.getItem("dr-opted-sound");
        if(opt==="1")enabled=true;
        else if(opt==="0")enabled=false;
        if (!enabled) sessionStorage.removeItem(turnKey);
      } catch (_) {}
      status();
      if (enabled) resume(); else if (ctx) pause();
    }
    window.addEventListener("pageshow",restoreSound);
    if (document.prerendering) document.addEventListener("prerenderingchange",restoreSound,{once:true});
    // Physical props use this mixer's mute, compressor, room and lifecycle.
    if (!reader) window.StudySound.deskOutput = () => active() && desk || null;
    return {scene,play,thunder,stopThunder};
  }
  window.StudySound={attach};
})();
