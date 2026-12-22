/** Magma Coil — Zone 5, Act 1. Normal level template with three volcanic shafts. */
(function (root) {
    'use strict';
    const E = root.SonicEngine || require('../sonic-engine');
    const art = (name, ...args) => root.MagmaCoilArt?.[name](...args);
    const checkpoints = [
        ['Magma Chamber',120,3760], ['First Eruption',3000,3760], ['Crossed Tunnels',6000,2944],
        ['Furnace Works',9500,2944], ['Crystal Reservoir',13000,1856], ['Final Eruption',16000,1856],
    ].map(([name,x,y],i) => ({ name: (i+1) + '. ' + name, x, y }));
    // Heights in world coordinates. Flooding never follows camera movement.
    const shafts = [
        { x:3200, y:3760, top:2944, count:3, wait:4, speed:24 },
        { x:9700, y:2944, top:1856, count:4, wait:3, speed:36 },
        { x:16100, y:1856, top:560, count:5, wait:2, speed:48 },
    ].map(s => ({ ...s, end:s.x+s.count*680, rise:(s.y-s.top)/s.count }));
    function reset(t,p) {
        t.coil.floods = shafts.map(s => {
            const done = !!p && p.x >= s.end && p.y < s.top + 40;
            return { ...s, done, started:false, age:0, surface:done ? s.top+108 : s.y+126, pulse:0 };
        });
        t.coil.active = null;
        for (const v of t.coil.vents) { v.height=0; v.warning=false; }
    }
    function update(t,p,h) {
        if (t.holdEruption || p.gameOver || p.state === E.STATE.DYING || t.goalPost?.spinning || t.goalPost?.cleared) return;
        const z=t.coil, feet=p.y+p.radii.height;
        z.active=null;
        for (const s of z.floods) {
            if (!s.started && !s.done && p.x >= s.x-120) {
                s.started=true; p.emit('heatWarning');
            }
            if (s.started && !s.done) {
                if (p.x >= s.end && feet <= s.top+12) s.done=true;
                else {
                    z.active=s;
                    const delay=s.wait*60;
                    s.age+=h;
                    if (s.age>=delay && s.age-h<delay) p.emit('lavaIgnite');
                    if (s.age>delay) {
                        // Catch up smoothly after big spring launches, always leaving reaction room.
                        const rate=s.speed+Math.min(150,Math.max(0,s.surface-feet-170)*.75);
                        s.surface=Math.max(s.top+44,s.surface-rate*Math.min(h,s.age-delay)/60);
                    }
                    s.pulse-=h;
                    if (s.pulse<=0) {
                        s.pulse=s.surface-feet<88 ? 45 : 114;
                        p.emit('magmaRumble');
                    }
                }
            }
            if (p.x >= s.x-200 && p.x < s.end+180 && feet>=s.surface) t.hurtPlayer(p,p.x-20);
        }
        for (const v of z.vents) {
            const phase=(t.clock+v.phase)%240;
            const warning=phase>=120 && phase<180;
            if (warning && !v.warning && Math.abs(p.x-v.x)<440) p.emit('heatWarning');
            v.warning=warning;
            v.height=phase<180 ? 0 : Math.round(86*Math.sin(Math.PI*(phase-180)/60));
            if (v.height && Math.abs(p.x-v.x)<16+p.radii.width && feet>=v.y-v.height && p.y-p.radii.height<v.y+6)
                t.hurtPlayer(p,v.x);
        }
        for (const pool of z.pools)
            if (p.x>=pool.x && p.x<pool.x+pool.w && feet>=pool.y && feet<=pool.y+100) t.hurtPlayer(p,pool.x+pool.w/2);
    }
    function rise(path,w,dy) {
        return path.ease(w/2,0,2*dy/w).ease(w/2,2*dy/w,0);
    }
    E.Terrain.registerLevel('z5_act1', {
        title:'Magma Coil Act 1', zone:5, zoneName:'MAGMA COIL', act:1, isBossAct:false, nextStage:'z5_act2',
        spritePresentation:'native', changingSkies:true, companion:'rosie', wallJump:true,
        animalZone:'ehz', animalTypes:['flicky','ricky'], bgm:'assets/magma_coil.wav',
        startX:0, endX:20000, deathY:4150, probeY:-300, holdEruptionOnTitle:true, cameraRiseLook:60, cameraMinY:-320, cameraMaxY:3630,
        theme:{ skyTop:'#210e31', skyMid:'#a42237', skyBottom:'#ff9440', groundA:'#442548',
            groundB:'#221632', loopA:'#b04435', loopB:'#5e263a', trimColor:'#fc903d', trimHighlight:'#ffe595' },
        checkpoints,
        buildTerrain(b,t) {
            const z=t.coil={ roads:[], steps:[], platforms:[], springs:[], bridges:[], galleries:[], walls:[],
                vents:[ [11160,2400], [11840,2128], [14700,1856], [15740,1856] ].map(([x,y],i)=>({x,y,phase:i*83})),
                pools:[{x:1920,y:3756,w:92},{x:2590,y:3756,w:84},{x:8580,y:2940,w:100},{x:15200,y:1852,w:96}] };
            t.sections=checkpoints.map(({name,x})=>({name,x}));
            function road(path,name) { z.roads.push(b.addFloor(path,{name})); }
            road(b.path(0,3760).flat(530).bump(600,24,1).flat(950).sWave(480,44).flat(820),'Caldera rail');
            road(b.path(5240,2944).flat(1100).bump(780,23,-1).flat(1080).bump(500,18,1).flat(1180),'Lower conduit');
            road(b.path(12420,1856).flat(1000).bump(610,30,-1).flat(900).bump(700,31,-1).flat(650),'Crystal bowl');
            road(b.path(19500,560).flat(500),'Sunrise rim');
            function gallery(path,name) { z.galleries.push(b.addShelf(path,{name,tier:'high'})); }
            gallery(b.path(790,3536).flat(200).bump(520,20,1).flat(400),'Obsidian vault');
            const express=b.path(6420,2648).flat(250);
            rise(express,580,152).flat(880);
            rise(express,640,-212).flat(270);
            gallery(express,'Copper express');
            const crossing=b.path(6610,2792).flat(280);
            rise(crossing,600,-240).flat(360);
            rise(crossing,710,312).flat(460);
            gallery(crossing,'Crossover sluice');
            gallery(b.path(6990,2350).flat(330),'Ember vault');
            gallery(b.path(13470,1590).flat(620).sWave(560,46).flat(260),'Amethyst ledge');
            gallery(b.path(14180,1370).flat(400),'Prism treasury');
            gallery(b.path(15080,1640).flat(610),'Sunstone cache');
            for (const [x,y,r] of [[1440,3760,108],[5570,2944,96],[7730,2800,106],[12710,1856,96],[14420,1856,112]])
                b.addLoop(x,y-r,r,'Magma coil '+x);
            const spring=(x,y,color='yellow')=>z.springs.push({x,y,color});
            const lift=(x,y,w,ampX,ampY,phase=0)=>z.platforms.push({x,y,w,ampX,ampY,phase,speed:.024});
            spring(680,z.roads[0].f(680),'red'); spring(6380,2944,'red'); spring(6910,z.galleries[2].f(6910));
            spring(13360,1856,'red'); spring(14000,1590); spring(14920,1856,'red'); spring(14756,1856,'red');
            lift(2030,3550,124,76,0); lift(6490,2796,112,0,92); lift(8820,2710,136,100,0);
            lift(13210,1730,130,0,106); lift(14756,1510,124,0,84); lift(15780,1710,90,0,84);
            for (const [x,y] of [[1560,3536],[7200,2350],[15520,1640]])
                z.walls.push({x,y,w:32,h:64});
            for (const x of [14680,14832]) {
                const nx=x===14680?1:-1;
                b.addWall(x,1320,x,1670,nx,0,'Prism chimney',{wallJump:true});
            }
            for (const s of shafts) for (let i=0;i<s.count;i++) {
                const x=s.x+680*i, y=s.y-i*s.rise;
                const step={x,y,rise:s.rise, index:i, shaft:s.x};
                z.steps.push(step);
                if (i===s.count-1) b.addShelf(b.path(x+618,s.top).flat(62),{name:'Exit lip'});
                if (i) b.addShelf(b.path(x-62,y).flat(242),{name:'Landing'});
                // A missed jump drops onto a finite catch ledge, progressively lost to lava.
                b.addShelf(b.path(x+120,y+56).flat(566),{name:'Rescue ledge',tier:'low'});
                // Short recovery springs feed a ledge one jump below the exit.
                // Riding the catch lane alone cannot clear an entire shaft.
                step.short = i===1 || (s.count===5 && i===4);
                spring(x+662,y+56,step.short?'yellow':'red');
                if(step.short) b.addShelf(b.path(x+576,y-196).flat(110),{name:'Recovery jump'});
                b.addWall(x+686,y-s.rise,x+686,y+60,-1,0,'Catch stop');
                const bridge=(s.count===3 && i===1) || (s.count===5 && i%2===0);
                const moving=(i+s.count)%3===1;
                if (bridge) z.bridges.push({x:x+210,y:y-64,w:176,h:36});
                else if (moving) lift(x+302,y-64,164,40,0,i);
                else b.addShelf(b.path(x+210,y-64).flat(176),{name:'Basalt step'});
                b.addShelf(b.path(x+432,y-128).flat(176),{name:'Launch plinth'});
                if (s.count===4 && i%2===0) {
                    // Piston crests bring the next landing within normal jump range.
                    lift(x+628,y-186,100,0,74,1.4);
                    step.piston=true;
                } else spring(x+550,y-128,s.count===5 && i===3?'red':'yellow');
                if(i!==1) lift(x+112,y-236,106,0,74,i);
            }
            for (const [x,y] of [[3420,3480],[10300,2670],[11520,2130],[17030,1260],[18840,660]])
                lift(x,y,110,62,0);
        },
        objects(t) {
            const z=t.coil;
            const floor=x=>z.roads.find(s=>x>=s.x0&&x<=s.x1).f(x);
            const monitors=[];
            for (const [item,coords] of Object.entries({
                shield:[[360,3760],[2800,3760],[9220,2944],[15920,1856]],
                rings:[[1710,3536],[3100,3760],[7150,2350],[9340,2944],[13580,1590],[15610,1640]],
                shoes:[[6720,z.galleries[1].f(6720)],[13110,1856]], invinc:[[8920,2588],[15360,1640]],
                '1up':[[7280,2350],[15660,1640]],
            })) for (const [x,y] of coords) monitors.push({item,x,y});
            return {
                platforms:z.platforms, springs:z.springs, breakableFloors:z.bridges, breakableWalls:z.walls,
                spikeClusters:[{x:1800,y:3536},{x:15198,y:1640}],
                monitors, starPosts:checkpoints.slice(1).map(({x,y})=>({x,y})),
                speedBoosters:t.loops.flatMap(l=>[200,-33].map(offset=>({x:l.cx-offset,y:l.cy+l.r-(offset<0?6:0),boost:12}))),
                dashRings:[{x:8380,y:2680,angleDeg:-24,boost:12},{x:19240,y:625,angleDeg:-30,boost:11}],
                enemies:[510,2330,6230,8120,9130,13300,15580].map((x,i)=>({kind:'crab',type:i%2?'crab':'motobug',
                    x,y:floor(x),minX:x-36,maxX:x+36,vx:1})).concat(
                    [1020,2470,7370,8950,13700,15400].map((x,i)=>({kind:'buzz',type:'buzz',x,y:floor(x)-152,phase:i})),
                    z.pools.map((v,i)=>({kind:'buzz',type:i%2?'masher':'chopper',x:v.x+v.w/2,y:v.y+20,phase:i}))),
                bigRing:{x:14400,y:1324},goalPost:{x:19780,y:560},capsule:null,
            };
        },
        setupObjects(r,t) {
            const z=t.coil;
            reset(t);
            for (const s of [...z.roads,...z.galleries])
                for (let x=s.x0+62;x<s.x1-152;x+=316) {
                    // Keep the spawn and checkpoint footprints free of automatic pickups.
                    if (checkpoints.some(cp=>Math.abs(cp.x-x-56)<90 && Math.abs(cp.y-s.f(x))<60)) continue;
                    if (!t.loops.some(l=>Math.abs(l.cx-x-60)<180 && Math.abs(s.f(x)-l.cy-l.r)<40))
                        r.addSurfaceRings(s,x,28,5,27);
                }
            r.addRingLine(200,3733,28,0,5);
            for (const s of z.steps) {
                for (let j=0;j<2;j++) r.addRingLine(s.x+144+j*216,s.y-54-j*64,30,-14,5);
                r.addRingLine(s.x+562,s.y-165,19,-28,5);
            }
            for (const loop of t.loops) r.addLoopRings(loop,14);
        },
        onPlayerPlaced:reset, onUpdate:update,
        drawBackground:(c,g)=>art('background',c,g), drawBack:(c,g)=>art('back',c,g),
        drawTerrain:(c,g)=>art('terrain',c,g), drawLoops:(c,g)=>art('loops',c,g),
        drawPlatform:(c,p,g)=>art('platform',c,p,g), drawFront:(c,g)=>art('front',c,g),
        drawHUD:(c,g)=>art('hud',c,g),
    });
})(typeof window !== 'undefined' ? window : globalThis);
