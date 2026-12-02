/** Sand knockback -> Ruby-powered giant -> exposed core. Shared Player owns all damage/rewards. */
(function(root,factory){
    const api=factory(root.SonicEngine||(typeof require==='function'?require('../sonic-engine'):null));
    if(typeof module==='object'&&module.exports)module.exports=api;
    root.PhantomGuardianBoss=api;
})(typeof window!=='undefined'?window:globalThis,function(E){
    'use strict';
    const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
    const CONFIG={left:1400,right:2920,floorY:560,triggerX:1400,sandLeft:2440,sandRight:2600};
    function create(_t,config={}){
        const c={...CONFIG,...config};
        return {kind:'phantomGuardian',config:c,...c,x:2000,y:c.floorY,phase:1,state:'dormant',
            active:false,defeated:false,hp:4,maxHP:4,age:0,stateAge:0,timer:0,flashTimer:0,
            facing:-1,knockV:0,vy:0,hits:0,cycle:0,aimX:0,shockwaves:[],effects:[],
            respawnSerial:null,awaitingRespawn:false,victoryAwarded:false};
    }
    function enter(b,state,timer){b.state=state;b.stateAge=0;b.timer=timer;}
    function effect(b,x,y,color){
        for(let i=0;i<10;i++)b.effects.push({x,y,vx:Math.cos(i*Math.PI/5)*2.4,vy:Math.sin(i*Math.PI/5)*2-1,life:30,color});
        if(b.effects.length>80)b.effects.splice(0,b.effects.length-80);
    }
    function bounce(p,x){
        p.state=E.STATE.AIRBORNE;p.groundSurface=null;p.xsp=(p.x<x?-1:1)*3.6;p.ysp=-6.5;
        p.jumped=false;p.springTwirl=false;p.dropDashReady=p.dropDashCharging=false;p.dropDashCharge=0;
    }
    function attacking(p){return p.curled&&!p.hurtPose&&p.state!==E.STATE.DYING;}
    function overlap(p,x,y,rx,ry){return Math.abs(p.x-x)<rx+p.radii.width&&Math.abs(p.y-y)<ry+p.radii.height;}
    function wave(b,p,x){
        for(const dir of [-1,1])b.shockwaves.push({x,y:b.floorY-9,vx:dir*3.4,life:200});
        if(b.shockwaves.length>12)b.shockwaves.splice(0,b.shockwaves.length-12);
        p.emit('guardianStomp',b);effect(b,x,b.floorY-5,'#ffdc8a');
    }
    function reset(t,b,p){
        Object.assign(b,create(t,b.config));b.respawnSerial=p.respawnSerial||0;
        // Reuse the existing arena ring objects on retry; do not append refills.
        for(const r of t.rings)if(r.x>b.left&&r.x<b.right)r.collected=false;
    }
    function step(t,b,p,h){
        if(p.gameOver||p.state===E.STATE.DYING){b.awaitingRespawn=true;return;}
        if(b.awaitingRespawn||(b.respawnSerial!==null&&b.respawnSerial!==(p.respawnSerial||0)))reset(t,b,p);
        if(t.capsule?.opened||t.capsule?.cleared)return;
        b.age+=h;b.stateAge+=h;b.timer-=h;b.flashTimer=Math.max(0,b.flashTimer-h);
        for(let i=b.effects.length-1;i>=0;i--){const e=b.effects[i];e.x+=e.vx*h;e.y+=e.vy*h;e.vy+=.06*h;e.life-=h;if(e.life<=0)b.effects.splice(i,1);}
        if(b.defeated)return;
        if(!b.active){
            if(p.x<b.triggerX)return;
            b.active=true;b.respawnSerial=p.respawnSerial||0;enter(b,'intro',100);p.emit('guardianStart',b);
            t.activeCheckpoint={x:1320,y:b.floorY};
        }
        // Arena bounds are released only by the final core hit. Keep the follower
        // on its shared collision-resolved history; it never runs boss contacts.
        if(p.x<b.left+18){p.x=b.left+18;if(p.xsp<0)p.xsp=0;if(p.gsp<0)p.gsp=0;}
        if(p.x>b.right-18){p.x=b.right-18;if(p.xsp>0)p.xsp=0;if(p.gsp>0)p.gsp=0;}
        if(p.grounded&&p.x>b.sandLeft&&p.x<b.sandRight){
            p.gsp*=Math.pow(.965,h);
        }
        if(b.state==='intro'){if(b.timer<=0)enter(b,'guard',70);return;}
        if(b.state==='sink'){
            b.y=b.floorY+Math.min(100,b.stateAge*.8);
            if(b.timer<=0){b.phase=2;b.x=2520;b.y=b.floorY;b.shockwaves.length=0;enter(b,'transform',140);p.emit('guardianTransform',b);}
            return;
        }
        if(b.state==='transform'){if(b.timer<=0)enter(b,'giantGuard',75);return;}
        if(b.phase===1){
            if(b.state==='knock'){
                b.x=clamp(b.x+b.knockV*h,b.left+90,b.right-90);
                if(b.x>=b.sandLeft&&b.x<=b.sandRight){enter(b,'sink',120);p.emit('guardianSink',b);return;}
                if(b.timer<=0){b.knockV=0;enter(b,'guard',65);}
            }else if(b.state==='guard'){
                b.facing=p.x<b.x?-1:1;
                if(b.timer<=0){b.aimX=clamp(p.x,b.x-90,b.x+90);enter(b,'warn',55);}
            }else if(b.state==='warn'&&b.timer<=0){b.vy=-5.5;enter(b,'jump',100);}
            else if(b.state==='jump'){
                b.x+=clamp(b.aimX-b.x,-.65*h,.65*h);b.vy+=.23*h;b.y+=b.vy*h;
                if(b.y>=b.floorY){b.y=b.floorY;wave(b,p,b.x);enter(b,'recover',95);}
            }else if(b.state==='recover'&&b.timer<=0)enter(b,'guard',70);
            if(b.flashTimer<=0&&b.state!=='knock'&&overlap(p,b.x,b.y-50,29,47)){
                if(attacking(p)){
                    const dir=p.x<b.x?1:-1;b.knockV=dir*5.4;b.hits++;b.flashTimer=50;
                    enter(b,'knock',30);effect(b,b.x,b.y-50,'#ffe6a0');bounce(p,b.x);p.emit('bossHit',b);
                }else t.hurtPlayer(p,b.x);
            }
        }else{
            if(b.state==='giantGuard'&&b.timer<=0){
                b.aimX=clamp(p.x,b.x-230,b.x+230);b.fistX=b.aimX;enter(b,'slamWarn',75);
            }else if(b.state==='slamWarn'&&b.timer<=0){enter(b,'slam',24);wave(b,p,b.fistX);}
            else if(b.state==='slam'&&b.timer<=0)enter(b,'giantOpen',180);
            else if(b.state==='giantOpen'&&b.timer<=0){b.cycle++;enter(b,'giantGuard',65);}
            else if(b.state==='core'&&b.timer<=0){b.cycle++;enter(b,'giantGuard',65);}
            else if(b.state==='hurt'&&b.timer<=0)enter(b,'giantGuard',80);
            if(b.state==='core'&&b.flashTimer<=0&&attacking(p)&&overlap(p,b.x,b.floorY-145,25,26)){
                b.hp--;b.flashTimer=65;bounce(p,b.x);effect(b,b.x,b.floorY-145,'#ff4de1');p.emit('guardianCoreHit',b);
                if(b.hp===0){
                    b.defeated=true;b.victoryAwarded=true;b.shockwaves.length=0;enter(b,'victory',0);
                    p.score+=3000;t.popups.push({x:b.x,y:b.floorY-180,text:'RUBY SHATTERED! +3000',life:150});p.emit('bossDefeat',b);
                }else enter(b,'hurt',65);
            }else if(b.state==='giantOpen'&&attacking(p)&&overlap(p,b.fistX,b.floorY-37,42,30)){
                enter(b,'core',240);bounce(p,b.fistX);effect(b,b.fistX,b.floorY-40,'#ffe491');p.emit('bossHit',b);
            }else if(b.state==='slam'&&overlap(p,b.fistX,b.floorY-40,50,40))t.hurtPlayer(p,b.fistX);
            else if(b.state!=='core'&&b.state!=='hurt'&&overlap(p,b.x,b.floorY-150,80,140)){
                if(attacking(p))bounce(p,b.x);else t.hurtPlayer(p,b.x);
            }
        }
        for(let i=b.shockwaves.length-1;i>=0;i--){
            const w=b.shockwaves[i];w.x+=w.vx*h;w.life-=h;
            if(overlap(p,w.x,w.y,14,7))t.hurtPlayer(p,w.x);
            if(w.life<=0||w.x<b.left||w.x>b.right)b.shockwaves.splice(i,1);
        }
    }
    function update(t,p,h=1){
        if(!t?.boss||t.boss.kind!=='phantomGuardian'||!Number.isFinite(h)||h<=0)return;
        const frames=Math.min(15,h),n=Math.ceil(frames);
        for(let i=0;i<n;i++)step(t,t.boss,p,frames/n);
    }
    function hint(b){
        if(b.defeated)return 'RUBY SHATTERED — FREE THE ANIMALS!';
        if(!b.active||b.state==='intro')return 'SPIN INTO THE GUARDIAN — PUSH HIM RIGHT INTO THE SAND';
        if(b.phase===1)return b.state==='warn'?'STOMP INCOMING — JUMP!':'KNOCK THE GUARDIAN INTO THE GLOWING SAND →';
        if(b.state==='transform')return 'THE PHANTOM RUBY IS MAKING HIM GIANT!';
        if(b.state==='slamWarn')return 'MOVE AWAY FROM THE MARKER — ARM SLAM!';
        if(b.state==='giantOpen')return 'HIT THE LOWERED FIST TO EXPOSE THE RUBY';
        if(b.state==='core')return 'RUBY EXPOSED — USE A LEDGE AND JUMP INTO IT!';
        return 'DODGE THE SLAM — THEN STRIKE HIS FIST';
    }
    return {create,update,hint};
});
