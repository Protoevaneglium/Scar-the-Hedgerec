'use strict';
const assert=require('assert'), E=require('../public/sonic-engine');
require('../public/levels/zone5_act1');
const {createGameHarness}=require('./helpers/game_harness');
const controls=require('./helpers/magma_controls');
const rates=[30,60,120,144];
const test=(name,fn)=>{fn();console.log('  PASS '+name);};
function fixture(index=0) {
    const t=new E.Terrain('z5_act1'), p=new E.Player(t);
    const cp=t.checkpoints[index];
    p.place(cp.x,0,cp.y);
    return {t,p,z:t.coil};
}
test('idle spawn and checkpoint starts stay clear of free pickups',()=>{
    for(let i=0;i<6;i++){
        const {p}=fixture(i);
        for(let n=0;n<120;n++)p.update({},1/60);
        assert.strictEqual(p.rings,0,'pickup at start '+i);
        assert.strictEqual(p.score,0);
    }
});
test('from spawn and every checkpoint, both characters escape by inputs alone',()=>{
    for(const hz of rates)for(let i=0;i<6;i++)for(const hero of ['scar','rosie']){
        const {t,p,z}=fixture(i);
        if(hero==='rosie')assert(p.swapCharacter());
        let deaths=0;
        p.events.deathStart=()=>deaths++;
        for(let f=0;f<hz*100&&!deaths&&!t.goalPost.cleared;f++) p.update(controls(p),1/hz);
        assert(!deaths && t.goalPost.cleared && z.floods.every(s=>s.done),[hz,i,hero,p.x,p.y]);
        assert.strictEqual(p.character,hero);
        assert.strictEqual(p.companion.character,hero==='scar'?'rosie':'scar');
    }
});
test('holding Right without platform jumps gets caught in each shaft',()=>{
    for(const checkpoint of [1,3,5]){
        const {p,t}=fixture(checkpoint);
        let deaths=0;
        p.events.deathStart=()=>deaths++;
        for(let n=0;n<60*45&&!deaths;n++)p.update({right:true},1/60);
        assert(deaths&&!t.goalPost.spinning,[checkpoint,p.x,p.y]);
    }
});
test('five real loops, optional spring route to giant ring, and marked chimney',()=>{
    for(const hz of rates){
        const {t,p}=fixture();
        assert(t.rings.length>=300 && t.platforms.length>=20 && t.lines.filter(l=>l.wallJump).length===2);
        assert.strictEqual(t.loops.length,5);
        for(const l of t.loops){
            p.place(l.cx-230,0,l.cy+l.r);
            let apex=false;
            for(let i=0;i<hz*4&&p.x<l.cx+l.r+60;i++){
                p.update({right:true},1/hz);
                if(p.grounded&&p.y<l.cy-l.r+32&&Math.abs(p.x-l.cx)<45)apex=true;
            }
            assert(apex&&p.x>=l.cx+l.r+60,[hz,l.cx,p.x,p.y]);
        }
        p.place(13950,0,1590);
        for(let i=0;i<hz*4&&!t.bigRing.collected;i++)p.update({right:true},1/hz);
        assert(t.bigRing.collected,[hz,p.x,p.y]);
    }
});
test('three warnings, world height, swap continuity, shield, hurt protection, rings and retry',()=>{
    for(const hz of rates)for(const [i,seconds] of [4,3,2].entries()){
        const {t,p,z}=fixture(1+i*2),s=z.floods[i];
        t.activeCheckpoint=t.checkpoints[1+i*2];
        p.place(s.x,0,s.y);
        const wave=z.floods[i], start=wave.surface;
        for(let n=0;n<hz*seconds;n++)p.update({},1/hz);
        assert(Math.abs(start-wave.surface)<.01);
        for(let n=0;n<hz;n++)p.update({},1/hz);
        assert(Math.abs(start-wave.surface-wave.speed)<.1);
        const before=[p.x,p.y,p.gsp,p.rings,wave.age,wave.surface];
        assert(p.swapCharacter());assert.deepStrictEqual([p.x,p.y,p.gsp,p.rings,wave.age,wave.surface],before);
        t.rings=[]; // Isolate damage from nearby ring pickups during knockback.
        p.shield=true;p.rings=12;p.invincTimer=90;wave.surface=s.y;
        p.update({},1/hz);assert(p.shield);
        p.invincTimer=0;p.update({},1/hz);assert(!p.shield&&p.rings===12&&p.invulnTimer>0);
        p.update({},1/hz);assert.strictEqual(p.rings,12);
        p.invulnTimer=0;wave.surface=p.y-10;p.update({},1/hz);assert.strictEqual(p.rings,0);
        p.invulnTimer=0;p.update({},1/hz);assert.strictEqual(p.state,E.STATE.DYING);
        for(let n=0;n<6*hz&&p.state===E.STATE.DYING;n++)p.update({},1/hz);
        assert.strictEqual(p.lives,2);assert.strictEqual(p.character,'rosie');
        assert.strictEqual(z.floods[i].surface,start);assert(p.y<start);
    }
});
test('low catch spring, broken bridge and timed geyser',()=>{
    const {t,p,z}=fixture();
    p.place(3862,0,3816);
    for(let n=0;n<130;n++)p.update({right:true},1/60);
    assert(p.x>3880&&p.y<3760);
    const bridge=t.breakableFloors[0];p.place(bridge.x+48,0,bridge.y);
    for(let n=0;n<100&&!bridge.broken;n++)p.update({},1/60);
    assert(bridge.broken);
    const v=z.vents[0];p.place(v.x,0,v.y);p.shield=true;
    let warned=false;
    t.clock=115;
    for(let n=0;n<90;n++){p.update({},1/60);if(v.warning)warned=true;}
    assert(warned&&!p.shield);
});
test('all eras, missing or delayed assets, title, pause, save and resume',()=>{
    for(const mode of ['loaded','missing','delayed']){
        const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,String(v))};
        const h=createGameHarness({stage:'z5_act1',storage,deferImages:mode==='delayed',
            failImages:mode==='missing'?['assets/scar_sheet.png','assets/common_objects.png','assets/enemies.png']:[]});
        try{
            const g=h.game;
            for(let cp=0;cp<6;cp++)for(const era of ['past','present','good_future']){
                g.gotoCheckpoint(cp);g.terrain.timeEra=era;g.render();
            }
            h.flushImages();g.gotoCheckpoint(3);g.player.swapCharacter();
            g.player.place(9700,0,2944);g.titleCard={...g.titleCard,timer:60,zoneName:'MAGMA COIL',act:1};
            h.frame();assert.strictEqual(g.terrain.coil.floods[1].age,0);
            g.titleCard=null;h.frame();const age=g.terrain.coil.floods[1].age;
            assert(age>0);g.paused=true;h.frame();assert.strictEqual(g.terrain.coil.floods[1].age,age);
            h.dispatchWindow('pagehide');
            const next=createGameHarness({search:'?nointro',storage});
            try{
                assert.strictEqual(next.game.stageName,'z5_act1');assert.strictEqual(next.game.cpIndex,3);
                assert.strictEqual(next.game.player.character,'rosie');assert(!next.game.terrain.coil.active);
            }finally{next.dispose();}
            const stats=h.canvasStats();assert(!stats.invalid&&!stats.restoreUnderflow&&!stats.unbalanced.length);
        }finally{h.dispose();}
    }
});
