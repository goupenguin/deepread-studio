// Lengths use a common desk unit. The renderers and hit areas use the same pivots.
export const R=.355, L=2.08, AXLE=3.10, SPAN=8.2;
export const baseX=i=>(i-2)*R*2;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const STEP=1/360;
const LIMIT=1.08;
const TAU=Math.PI*2;

export class Cradle {
  constructor(impact=()=>{}) {
    this.impact=impact;
    this.balls=Array.from({length:5},(_,i)=>({x:baseX(i),a:0,v:0,held:false}));
    this.reset();
  }
  reset() {
    this.balls.forEach(b=>{b.a=b.v=0;b.held=false;});
    this.active=false;
    this.carry=this.time=this.quiet=0;
    this.strike=-1;
  }
  // The balls between the picked one and the nearest end travel together.
  hold(side,count,angle) {
    this.balls.forEach((b,i)=>{
      b.held=side<0 ? i<count : i>=5-count;
      if(b.held){ b.a=side*clamp(angle,0,LIMIT); b.v=0; }
    });
    this.quiet=0;
    this.active=true;
  }
  release(inward=0) {
    for(const b of this.balls) if(b.held){
      b.held=false;
      b.v=-Math.sign(b.a)*clamp(inward,0,2.1);
    }
    this.quiet=0;
    this.active=true;
  }
  drop(side=-1,count=1,angle=.88) {
    this.reset();
    if (side===0) {
      this.balls[0].a=-angle;
      this.balls[4].a=angle;
    } else this.hold(side,count,angle);
    this.release();
  }
  step(seconds) {
    if(!this.active) return;
    this.carry+=clamp(seconds,0,.075);
    while(this.carry+1e-10>=STEP){
      this.carry-=STEP;
      this.time+=STEP;
      for(const b of this.balls) {
        if (b.held) continue;
        b.v-=STEP*(44*Math.sin(b.a)+.12*b.v);
        b.a+=STEP*b.v;
        if(Math.abs(b.a)>LIMIT){b.a=Math.sign(b.a)*LIMIT;b.v*=-.65;}
      }
      // Resolve impulses along the line of centres, projected onto each tangent.
      // Sweep both directions so either outside ball can pass a hit through the row.
      let peak=0;
      for(let pass=0;pass<4;pass++) {
        let touched=false;
        for(let k=0;k<4;k++){
          const i=pass%2 ? 3-k : k;
          const a=this.balls[i], b=this.balls[i+1];
          if(a.held&&b.held || (a.a<=b.a && a.v<=b.v)) continue;
          const sa=Math.sin(a.a), ca=Math.cos(a.a), sb=Math.sin(b.a), cb=Math.cos(b.a);
          const dx=b.x-a.x+L*(sb-sa),dy=L*(ca-cb);
          if(dx*dx+dy*dy>4*R*R+1e-9) continue;
          const distance=Math.hypot(dx,dy)||1;
          const u=a.held ? 0 : (ca*dx+sa*dy)/distance;
          const v=b.held ? 0 : (cb*dx+sb*dy)/distance;
          const denom=u*u+v*v;
          if (denom<1e-6) continue;
          const overlap=Math.max(0,2*R-distance)/L/denom;
          a.a-=u*overlap;b.a+=v*overlap;
          const speed=a.v*u-b.v*v;
          if(speed>1e-6) {
            const impulse=(speed>.25?1.992:1.3)*speed/denom;
            a.v-=u*impulse;b.v+=v*impulse;
            peak=Math.max(peak,speed);
            touched=true;
          } else if(overlap>1e-6) touched=true;
        }
        if(!touched) break;
      }
      if(peak>.28 && this.time-this.strike>.082) {
        this.strike=this.time;
        this.impact(Math.min(1,peak*.18));
      }
      this.quiet=this.balls.some(b=>b.held || Math.abs(b.a)>.006 || Math.abs(b.v)>.045) ? 0 : this.quiet+STEP;
      if(this.quiet>.15){this.reset();break;}
    }
  }
}

export class Token {
  constructor(impact=()=>{}) { this.impact=impact; this.reset(); }
  reset() {
    this.pitch=0;this.azimuth=-.14;this.speed=0;this.height=0;
    this.lean=0;this.air=0;this.active=this.held=false;this.face=0;
  }
  grasp() {
    if(this.air) this.land(false);
    this.active=this.held=true;
    this.speed=this.lean=0;
  }
  turn(dx,dy) {
    this.azimuth+=dx*5;
    this.pitch=clamp(this.pitch+dy*5,-TAU*2,TAU*2);
  }
  release(speed) {
    this.held=false;
    this.speed=clamp(speed,-28,28);
    this.face=Math.round(this.pitch/Math.PI);
    this.active=true;
  }
  toss(direction=1) {
    this.held=false;
    this.start=this.pitch;
    this.face=Math.round(this.pitch/Math.PI)+Math.sign(direction||1)*3;
    this.air=1;
    this.speed=(direction<0?-1:1)*7;
    this.active=true;
  }
  land(audible=true) {
    this.air=this.height=this.lean=0;
    this.face=Math.abs(this.face)%2;
    this.pitch=this.face*Math.PI;
    if(audible)this.impact();
  }
  step(seconds) {
    if(!this.active || this.held)return;
    const dt=clamp(seconds,0,.075);
    this.azimuth+=this.speed*(1-Math.exp(-1.64*dt))/1.64;
    this.speed*=Math.exp(-1.64*dt);
    if(this.air) {
      this.air=Math.max(0,this.air-dt/.86);
      const t=1-this.air;
      this.height=4*t*(1-t);
      this.pitch=this.start+(this.face*Math.PI-this.start)*t;
      if(!this.air)this.land();
    } else this.pitch+=(this.face*Math.PI-this.pitch)*(1-Math.exp(-16*dt));
    this.lean=Math.min(.78,Math.abs(this.speed)*.048)*Math.sin(this.azimuth*1.8);
    if(!this.air&&Math.abs(this.speed)<.025&&Math.abs(this.pitch-this.face*Math.PI)<.001) {
      this.land(false);
      this.azimuth%=TAU;
      this.speed=0;this.active=false;
    }
  }
}
