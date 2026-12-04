'use strict';
const assert=require('assert'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const E=require('../public/sonic-engine'),Boss=require('../public/levels/phantom_guardian_boss');
require('../public/levels/zone3_act3');
const {createGameHarness}=require('./helpers/game_harness'),{decodePng}=require('./helpers/png_pixels');
const test=(name,fn)=>{fn();console.log('  PASS '+name);};
function fixture(){const t=new E.Terrain('z3_act3');return {t,p:new E.Player(t)};}
function frames(p,hz,seconds,input={},stop=()=>false){
    for(let i=0;i<seconds*hz;i++){p.update(typeof input==='function'?input(i):input,1/hz);if(stop())return true;}return false;
}
function wait(t,p,hz,state,seconds=12){
    p.place(1540,0,560);p.invulnTimer=10000;
    assert(frames(p,hz,seconds,{},()=>t.boss.state===state),`waiting for ${state}, got ${t.boss.state}`);
}
function jumpHit(p,hz,x,floor,speed,stop){
    p.place(x,0,floor);p.gsp=speed;p.invulnTimer=10000;
    return frames(p,hz,2,i=>({right:speed>0,left:speed<0,jumpPressed:i===0,jumpHeld:true}),stop);
}
function defeat(t,p,hz){
    wait(t,p,hz,'guard');const b=t.boss;
    for(let i=0;i<8&&b.phase===1&&b.state!=='sink';i++){
        if(b.state!=='guard'&&b.state!=='recover')wait(t,p,hz,'guard');
        const hits=b.hits;
        assert(jumpHit(p,hz,b.x-95,560,6,()=>b.hits>hits),'real jump must knock the Guardian');
        frames(p,hz,.6,{},()=>b.state==='sink');
    }
    assert.strictEqual(b.state,'sink','rightward strikes must reach the sand');
    wait(t,p,hz,'giantGuard');assert.strictEqual(b.phase,2);
    for(let i=0;i<4;i++){
        wait(t,p,hz,'giantOpen');
        assert(jumpHit(p,hz,b.fistX-80,560,5,()=>b.state==='core'),'a jump into the lowered fist must expose the Ruby');
        const hp=b.hp;
        assert(jumpHit(p,hz,2340,476,4,()=>b.hp<hp),'Ruby must be reachable from the real west launch ledge');
        assert.strictEqual(b.hp,hp-1);
    }
    assert(b.defeated&&b.hp===0&&b.victoryAwarded);
}
console.log('\nZone 3 Act 3 — Phantom Guardian');
test('approach, every checkpoint and both detours recover into the arena at 30/60/144 Hz',()=>{
    for(const hz of [30,60,144])for(const start of [{x:140,y:560},{x:850,y:410},{x:1080,y:485},{x:1320,y:560}]){
        const {t,p}=fixture();p.place(start.x,0,start.y);p.shield=true;
        assert(frames(p,hz,20,{right:true},()=>t.boss.active),`${hz}: route ${start.x}`);
        assert.strictEqual(p.lives,3);assert(p.companion&&t.capsule.lockedUntilBoss&&!t.goalPost);
        assert(t.activeCheckpoint&&t.activeCheckpoint.x===1320);
    }
});
test('both characters defeat the full boss through real jump physics and release the shared capsule',()=>{
    for(const hz of [30,60,144])for(const character of ['scar','rosie']){
        const {t,p}=fixture();if(character==='rosie')p.swapCharacter();
        defeat(t,p,hz);assert.strictEqual(p.character,character);
        p.x=t.capsule.x;p.y=t.capsule.y-130;p.xsp=p.gsp=0;p.ysp=2;p.curl();p.state=E.STATE.AIRBORNE;
        assert(frames(p,hz,5,{},()=>t.capsule.cleared),'capsule rescues animals and completes the act');
        assert.strictEqual(p.swapCharacter(),false,'completed rescue blocks swapping');
        assert(t.animals.length>0);const score=p.score;frames(p,hz,1);assert.strictEqual(p.score,score);
    }
});
test('wrong-side strikes push away from sand and held contact cannot count twice',()=>{
    const {t,p}=fixture();wait(t,p,60,'guard');const b=t.boss,x=b.x;
    assert(jumpHit(p,60,b.x+95,560,-6,()=>b.hits>0));
    frames(p,60,.6);assert(b.x<x&&b.phase===1);
    const hits=b.hits;p.x=b.x;p.y=b.y-50;p.curl();Boss.update(t,p,1);assert.strictEqual(b.hits,hits);
});
test('damage, sand escape, death in each phase and repeated resets retain ordinary recovery',()=>{
    for(const hz of [30,60,144]){
        const {t,p}=fixture();wait(t,p,hz,'guard');
        p.place(t.boss.x,0,560);p.rings=10;p.invulnTimer=0;Boss.update(t,p,1);assert.strictEqual(p.rings,0);assert(p.invulnTimer>0);
        p.place(2480,0,560);p.invulnTimer=10000;
        assert(frames(p,hz,4,i=>({left:true,jumpPressed:i===0,jumpHeld:true}),()=>p.x<2440),'sand must be escapable');
        for(const phase of [1,2]){
            t.boss.phase=phase;t.boss.hp=1;t.boss.state=phase===1?'recover':'core';t.boss.timer=200;
            p.invulnTimer=0;p.rings=0;p.shield=false;t.hurtPlayer(p,p.x+30);
            const serial=p.respawnSerial;assert(frames(p,hz,7,{},()=>p.respawnSerial!==serial));p.update({},1/hz);
            assert(t.boss.phase===1&&!t.boss.active&&t.boss.hp===4&&!t.boss.shockwaves.length);
            assert(Math.abs(p.x-1320)<20,'checkpoint must be before combat');
        }
        const counts=[t.surfaces.length,t.rings.length];for(let i=0;i<8;i++){t.resetObjects();assert.deepStrictEqual([t.surfaces.length,t.rings.length],counts);}
    }
});
test('real E/on-screen switching preserves encounter state; pause and asset failures render safely',()=>{
    for(const mode of ['complete','missing','delayed']){
        const h=createGameHarness({stage:'z3_act3',deferImages:mode==='delayed',failImages:mode==='missing'?['assets/models/sprite_cel.png','assets/phantom_boss.png','assets/rosie.png',...require('../public/assets/models/manifest.json').textures.cel.map(p=>p.file)]:[]}),g=h.game;
        try{
            g.gotoCheckpoint(1);g.player.place(1500,0,560);h.frame();const b=g.terrain.boss;
            const key=()=>h.dispatchWindow('keydown',{code:'KeyE',repeat:false,preventDefault(){}});
            key();h.frame();assert.strictEqual(g.player.character,'rosie');assert.strictEqual(g.player.companion.character,'scar');
            h.dispatchWindow('keyup',{code:'KeyE'});assert.strictEqual(b.hp,4);
            for(const era of ['present','past','good_future'])for(const phase of [1,2])for(const state of phase===1?['guard','warn','sink']:['transform','slamWarn','giantOpen','core','victory']){
                b.phase=phase;b.state=state;b.fistX=2240;g.terrain.timeEra=era;g.render();
            }
            g.paused=true;const age=b.age;for(let i=0;i<10;i++)h.frame();assert.strictEqual(b.age,age);
            h.flushImages();g.render();assert.strictEqual(h.canvasStats().invalid,0);assert.strictEqual(h.canvasStats().restoreUnderflow,0);
        }finally{h.dispose();}
    }
});
test('live and interrupted Act 2 completion preserve Rosie into Act 3',()=>{
    const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,String(v))};
    const h=createGameHarness({stage:'z3_act2',storage});
    try{
        const g=h.game;g.gotoCheckpoint(0);g.player.swapCharacter();g.terrain.goalPost.spinning=true;g.saveProgress();
        const saved=JSON.parse(storage.getItem(g.progressKey()));assert.strictEqual(saved.stage,'z3_act3');assert.strictEqual(saved.character,'rosie');
        g.loadStage('z3_act3',{carryover:true,skipTitleCard:true});assert.strictEqual(g.player.character,'rosie');assert.strictEqual(g.player.companion.character,'scar');
    }finally{h.dispose();}
    const resumed=createGameHarness({search:'?nointro',storage});try{assert.strictEqual(resumed.game.stageName,'z3_act3');assert.strictEqual(resumed.game.player.character,'rosie');}finally{resumed.dispose();}
});
test('native source hashes/crops and both cel characters are present with deterministic lineage',()=>{
    const dir=path.resolve(__dirname,'../public/assets'),m=JSON.parse(fs.readFileSync(path.join(dir,'phantom_boss_sources/manifest.json')));
    const hash=b=>crypto.createHash('sha256').update(b).digest('hex'),atlasBytes=fs.readFileSync(path.join(dir,'phantom_boss.png')),atlas=decodePng(atlasBytes);
    assert.strictEqual(hash(atlasBytes),m.atlasSha256);const atlasPixels=Buffer.from(atlas.data);
    for(const s of Object.values(m.sources))assert.strictEqual(hash(fs.readFileSync(path.join(dir,'phantom_boss_sources',s.file))),s.sha256);
    for(const f of Object.values(m.frames)){
        const r=f.atlasRect,bytes=Buffer.alloc(r.w*r.h*4);
        for(let y=0;y<r.h;y++)atlasPixels.copy(bytes,y*r.w*4,((r.y+y)*atlas.width+r.x)*4,((r.y+y)*atlas.width+r.x+r.w)*4);
        assert.strictEqual(hash(bytes),f.pixelSha256);
        const source=decodePng(fs.readFileSync(path.join(dir,'phantom_boss_sources',m.sources[f.source].file))),s=f.sourceRect;
        const keys=new Set(m.sources[f.source].transparentColors.map(c=>c.join(',')));
        for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++){
            const at=(y*r.w+x)*4,from=((s.y+y)*source.width+s.x+x)*4,rgba=Buffer.from(source.data.subarray(from,from+4));
            if(bytes[at+3])assert(bytes.subarray(at,at+4).equals(rgba),'native sprite pixels must exactly match the supplied source');
            else if(!f.componentSeed)assert(keys.has(Array.from(rgba.subarray(0,3)).join(','))||rgba[3]===0,'only background keys may be removed');
        }
    }
    const models=JSON.parse(fs.readFileSync(path.join(dir,'models/manifest.json')));
    assert.strictEqual(hash(fs.readFileSync(path.join(dir,'models/sprite_cel.png'))),models.celAtlasSha256);
    for(const prefix of ['scar_sheet.png:','rosie.png:','phantom_boss.png:','common_objects.png:'])assert(Object.keys(models.frames).some(k=>k.startsWith(prefix)));
});
