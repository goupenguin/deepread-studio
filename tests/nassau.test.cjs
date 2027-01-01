const {test}=require('node:test');
const assert=require('node:assert/strict');
const physics=import('../tools/nassau-physics.js');
test("each end transfers one and two balls without adding energy",async()=>{
  const {Cradle}=await physics;
  for(const side of [-1,1]) for(const count of [1,2]) {
    let hits=0;
    const c=new Cradle(()=>hits++);
    c.drop(side,count,.88);
    let peak=0;
    for(let frame=0;frame<3*120;frame++) {
      c.step(1/120);
      const energy=c.balls.reduce((s,b)=>s+44*(1-Math.cos(b.a))+b.v*b.v/2,0);
      assert.ok(energy<count*44*(1-Math.cos(.88))*1.01,energy);
      if(frame<76)peak=Math.max(peak,...c.balls.map(b=>-side*b.a));
      if(frame===55) assert.equal(c.balls.filter(b=>-side*b.a>.5).length,count);
    }
    assert.ok(peak>.69);
    assert.ok(hits>=4&&hits<=8,hits);
  }
});
test("same pendulum clock at 30, 60, 90, 120 and 144 Hz", async()=>{
  const {Cradle}=await physics;
  let expected;
  for(const hz of [30,60,90,120,144]) {
    const c=new Cradle();c.drop(-1,2);
    for(let i=0;i<3*hz;i++)c.step(1/hz);
    const a=c.balls.map(b=>b.a);
    expected??=a;
    assert.deepEqual(a,expected);
    c.hold(1,1,.72);c.step(.04);assert.equal(c.balls[4].a,.72);
    c.release();c.reset();assert.ok(!c.active);
  }
});
test("flips land on alternate faces and spin settles", async()=>{
  const {Token}=await physics;
  for(const hz of [30,60,90,144]){
    let hits=0;
    const coin=new Token(()=>hits++);
    for(let k=1;k<=4;k++){
      coin.toss(k%2?1:-1);
      for(let i=0;i<hz*5;i++)coin.step(1/hz);
      assert.equal(coin.face,k%2);
      assert.equal(coin.height,0);
      assert.equal(coin.active,false);
      assert.equal(hits,k);
    }
    coin.grasp();coin.turn(.2,.58);coin.release(-12);
    for(let i=0;i<hz*6;i++)coin.step(1/hz);
    assert.equal(coin.face,1);
    assert.ok(!coin.active);
  }
});
