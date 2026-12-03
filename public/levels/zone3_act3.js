/** Zone 3 Act 3: Phantom Guardian. Shared boss-act template and Scar/Rosie party. */
(function(root){
    'use strict';
    const E=root.SonicEngine||(typeof require==='function'?require('../sonic-engine'):null);
    const Boss=root.PhantomGuardianBoss||(typeof require==='function'?require('./phantom_guardian_boss'):null);
    const art=(name,...args)=>root.PhantomGuardianArt?.[name]?.(...args);
    E.Terrain.registerLevel('z3_act3',{
        title:'Phantom Guardian Act 3',zone:3,zoneName:'PHANTOM GUARDIAN',act:3,isBossAct:true,nextStage:'z4_act1',
        bgm:'assets/phantom_guardian.wav',startX:0,endX:3320,deathY:1100,probeY:-500,
        cameraMinY:-240,cameraMaxY:400,wallJump:true,spritePresentation:'volume',spriteStyle:'cel',
        changingSkies:true,companion:'rosie',animalZone:'lz',animalTypes:['flicky','pocky'],
        theme:{skyTop:'#171d48',skyMid:'#6b4178',skyBottom:'#ffca9d',groundA:'#dba75f',groundB:'#75475b',
            loopA:'#f5cf82',loopB:'#9c6257',trimColor:'#45d7d2',trimHighlight:'#d7fff4'},
        buildTerrain(b,t){
            const main=b.addFloor(b.path(0,560).flat(3320),{name:'continuous sand temple recovery floor'});main.thickness=130;
            b.addLoop(520,460,100,'Crystal entrance loop');
            const upper=b.addShelf(b.path(780,410).flat(320),{name:'crystal crown detour',tier:'high'});
            const middle=b.addShelf(b.path(1010,485).flat(210),{name:'ruin return step',tier:'mid'});
            const ledges=[b.addShelf(b.path(2220,476).flat(140),{name:'west Ruby launch ledge',tier:'mid'}),
                b.addShelf(b.path(2660,476).flat(140),{name:'east Ruby launch ledge',tier:'mid'})];
            for(const s of [upper,middle,...ledges])s.thickness=32;
            b.addWall(24,160,24,560,1,0,'western temple wall');b.addWall(3296,160,3296,560,-1,0,'eastern temple wall');
            t.z3a3={main,upper,middle,ledges};
            t.sections=[{name:'Crystal Sand Gate',x:0},{name:'Phantom Guardian',x:1400},{name:'Rescue Chamber',x:3000}];
        },
        checkpoints:[{name:'1. Crystal Sand Gate',x:140,y:560},{name:'2. Guardian Arena',x:1320,y:560}],
        objects:{
            rings:[],monitors:[{x:200,y:560,item:'shield'},{x:970,y:410,item:'1up'},{x:1260,y:560,item:'rings'}],
            starPosts:[{x:1320,y:560}],springs:[{x:750,y:560,color:'yellow'}],spikeClusters:[],
            platforms:[{x:1160,y:435,w:64,ampY:22,speed:.025}],speedBoosters:[{x:300,y:560,boost:11.8}],
            enemies:[{kind:'crab',type:'motobug',x:850,y:560,minX:820,maxX:920,vx:.7},
                {kind:'crab',type:'crab',x:1140,y:560,minX:1120,maxX:1180,vx:.6},
                {kind:'buzz',type:'buzz',x:1080,y:330,minX:1020,maxX:1130,vx:.6}],
            bigRing:{x:1000,y:350},goalPost:null,capsule:{x:3120,y:560,lockedUntilBoss:true}
        },
        createBoss:t=>Boss.create(t),
        setupObjects(r,t){
            r.addRingLine(340,532,26,0,5);r.addLoopRings(t.loops[0],12);r.addRingLine(810,382,27,0,10);
            for(const x of [1440,1740,2120,2740])r.addRingLine(x,532,28,0,4);
        },
        onUpdate:(t,p,h)=>Boss.update(t,p,h),
        drawBackground:(c,g)=>art('drawBackground',c,g),drawBack:(c,g)=>art('drawBack',c,g),
        drawTerrain:(c,g)=>art('drawTerrain',c,g),drawFront:(c,g)=>art('drawFront',c,g),
        drawBoss:(c,b,g)=>art('drawBoss',c,b,g),drawHUD:(c,g)=>art('drawHUD',c,g)
    });
})(typeof window!=='undefined'?window:globalThis);
