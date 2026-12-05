/** Real GPU renderer regression: compare full-atlas stalls with exact-pixel texture pages. */
'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert');
const {chromium}=require('playwright'),{startServer}=require('../server');
const out=path.resolve('output/qa/render-performance');fs.mkdirSync(out,{recursive:true});
const report={passed:false,errors:[],views:[],targetBudgetsMs:{fps60:1000/60,fps120:1000/120},limitations:['Recorded Chromium/GPU host only; canvas submission and RAF timings do not certify every physical device or a physical 120 Hz display.']};
const summary=values=>{const v=[...values].sort((a,b)=>a-b);return{samples:v.length,medianMs:v[Math.floor(v.length*.5)],p95Ms:v[Math.min(v.length-1,Math.floor(v.length*.95))],maxMs:v[v.length-1]};};
async function main(){
    const server=startServer({port:0,host:'127.0.0.1',nativeOnly:true,open:false,log:()=>{}});await new Promise(r=>server.once('listening',r));
    let browser;
    try{
        browser=await chromium.launch({headless:true,...(process.env.SCAR_BROWSER_PATH?{executablePath:process.env.SCAR_BROWSER_PATH}:{})});
        const system=await (await browser.newBrowserCDPSession()).send('SystemInfo.getInfo');report.renderer=system.gpu.auxAttributes?.glRenderer;
        const page=await browser.newPage({viewport:{width:1100,height:720}});page.on('pageerror',e=>report.errors.push(String(e)));
        await page.goto(`http://127.0.0.1:${server.address().port}/?nointro&stage=z4_act1`);await page.waitForFunction(()=>window.sonicGame?.scarSheetLoaded);
        await page.addStyleTag({content:'#pause-panel{display:none!important}'});
        await page.evaluate(()=>{const g=sonicGame;g.gotoCheckpoint(0);g.paused=true;g.titleCard=null;g.fadeAlpha=0;});
        const views=await page.evaluate(()=>sonicGame.getCampaignStages().flatMap(stage=>{
            const g=sonicGame;g.loadStage(stage,{skipTitleCard:true,skipFade:true});
            const n=g.terrain.checkpoints.length,indices=stage==='z4_act1'?Array.from({length:n},(_,i)=>i):[...new Set([0,Math.floor(n/2),n-1])];
            return indices.map(cp=>({stage,cp}));
        }));
        views.push({stage:'z3_act3',cp:1,bossPhase:'giantOpen'});
        for(const view of views){
            await page.evaluate(({stage,cp,bossPhase})=>{const g=sonicGame;g.loadStage(stage,{skipTitleCard:true,skipFade:true});g.gotoCheckpoint(cp);g.paused=true;g.stageTime=15;
                if(bossPhase){Object.assign(g.terrain.boss,{active:true,phase:2,state:bossPhase,x:2520,y:560,fistX:2240});g.player.place(2200,0,560);g.snapCamera();}
                g.render();},view);
            // Let lazy page images decode; keep cold loading out of steady-frame measurements.
            await page.waitForTimeout(100);
            const times=await page.evaluate(async()=>{
                const g=sonicGame,render=g.render,values=[];
                // One render per display callback. An unpaced burst measures
                // queue backpressure from submitting hundreds of FPS, not the
                // 60/120 Hz workload. Suppress the normal paused-loop render
                // while this sampler owns drawing, then restore it reliably.
                g.render=()=>{};
                try{for(let i=0;i<48;i++){
                    await new Promise(requestAnimationFrame);g.terrain.clock++;
                    const at=performance.now();render.call(g);
                    if(i>=12)values.push(performance.now()-at);
                }return values;}finally{g.render=render;}
            });
            const result={...view,...summary(times)};report.views.push(result);
            assert(result.medianMs<1000/120,`${view.stage}/${view.cp}: median exceeds the 120 FPS submission budget: ${result.medianMs}ms`);
            assert(result.p95Ms<1000/60,`${view.stage}/${view.cp}: p95 exceeds the 60 FPS submission budget: ${result.p95Ms}ms`);
        }
        report.activeChase=[];
        for(const stage of ['z4_act2','z4_act3'])for(const hz of [60,120]){
            const result=await page.evaluate(async({hz,stage})=>{
                const g=sonicGame;g.loadStage(stage,{skipTitleCard:true,skipFade:true});g.gotoCheckpoint(1);g.paused=true;
                if(stage==='z4_act2'){g.terrain.z4a2.chase.grace=0;g.terrain.z4a2.chase.x=g.player.x-340;}
                else{g.terrain.boss.grace=0;g.terrain.boss.timer=1;}
                const times=[],dt=1/hz,render=g.render;g.render=()=>{};
                try{for(let i=0;i<hz*3;i++){
                    await new Promise(requestAnimationFrame);
                    const at=performance.now();g.player.update({right:true},dt);g.updateCamera(dt);render.call(g);
                    if(i>=hz)times.push(performance.now()-at);
                }}finally{g.render=render;}
                return{times,x:g.player.x,clock:g.terrain.clock};
            },{hz,stage});
            const sample={stage,hz,...summary(result.times),x:result.x,clock:result.clock};report.activeChase.push(sample);
            assert(sample.medianMs<1000/120,'active chase update/render has headroom for 120 Hz');
            assert(sample.p95Ms<1000/60,'active chase update/render stays within 60 Hz tail budget');
        }
        // Repeated rendering must not rewrite unchanged DOM controls each frame.
        report.idleControlMutations=await page.evaluate(async()=>{
            const g=sonicGame;g.loadStage('z3_act2',{skipTitleCard:true,skipFade:true});g.paused=true;g.render();
            let count=0;const observer=new MutationObserver(records=>{count+=records.length;});
            for(const id of ['btn-swap','btn-talk','pause-panel','gamepad-status','rosie-dialogue'])observer.observe(document.getElementById(id),{attributes:true,childList:true,subtree:true});
            for(let i=0;i<120;i++)g.render();await Promise.resolve();observer.disconnect();return count;
        });
        assert.strictEqual(report.idleControlMutations,0,'unchanged controls do not trigger DOM mutations at 120 Hz');
        // Measure normal animation before the synthetic atlas stress. A bracketed
        // blank-canvas control detects hosted compositor/RAF throttling separately
        // from game rendering; a healthy host still requires the absolute budget.
        const pacing=await page.evaluate(async()=>{
            const g=sonicGame,render=g.render;
            g.loadStage('z4_act1',{skipTitleCard:true,skipFade:true});g.gotoCheckpoint(0);g.paused=true;g.stageTime=15;
            async function sample(count){for(let i=0;i<20;i++)await new Promise(requestAnimationFrame);const gaps=[];let last=await new Promise(requestAnimationFrame);for(let i=0;i<count;i++){const at=await new Promise(requestAnimationFrame);gaps.push(at-last);last=at;}return gaps;}
            function blank(){this.ctx.clearRect(0,0,this.W,this.H);}
            try{g.render=blank;const before=await sample(60);g.render=render;const game=await sample(120);g.render=blank;const after=await sample(60);return{control:before.concat(after),game};}
            finally{g.render=render;}
        });
        const intervals=values=>({...summary(values),over50ms:values.filter(t=>t>50).length});
        report.controlFrameIntervals=intervals(pacing.control);report.frameIntervals=intervals(pacing.game);
        const control=report.controlFrameIntervals,game=report.frameIntervals;
        report.hostSchedulesAt60Hz=control.medianMs<20&&control.p95Ms<32&&control.over50ms<12;
        if(report.hostSchedulesAt60Hz){
            assert(game.over50ms<12,'steady frame scheduling must not repeatedly stall for 50ms on a healthy host');
        }else{
            assert(game.over50ms<=control.over50ms+12,'game must not add repeated long frames beyond the blank-canvas host control');
            assert(game.medianMs<=control.medianMs*1.5+4,'game median pacing must remain close to the host control');
            assert(game.p95Ms<=control.p95Ms*1.5+16,'game tail pacing must remain close to the host control');
        }
        await page.evaluate(()=>{const g=sonicGame;g.loadStage('z4_act1',{skipTitleCard:true,skipFade:true});g.gotoCheckpoint(0);g.paused=true;g.stageTime=15;
            const data=ScarSpriteModelData,c=g.ctx;window.__perfPages=data.textures;data.textures=null;
            window.__perfDraw=c.drawImage;window.__legacyDrawn=false;c.drawImage=function(source,...args){if(source.src?.endsWith('/sprite_models.png'))window.__legacyDrawn=true;return __perfDraw.call(this,source,...args);};g.render();});
        await page.waitForFunction(()=>window.__legacyDrawn);
        const legacy=await page.evaluate(()=>{const values=[];for(let i=0;i<12;i++){const t=performance.now();sonicGame.render();values.push(performance.now()-t);}return values;});
        report.legacyFullAtlas=summary(legacy);
        await page.evaluate(()=>{ScarSpriteModelData.textures=window.__perfPages;sonicGame.ctx.drawImage=window.__perfDraw;sonicGame.render();});
        await page.waitForTimeout(200);
        const paged=await page.evaluate(()=>{const g=sonicGame;for(let i=0;i<5;i++)g.render();const values=[];for(let i=0;i<120;i++){const t=performance.now();g.render();values.push(performance.now()-t);}return values;});
        report.pagedAtlas=summary(paged);report.improvement=report.legacyFullAtlas.medianMs/Math.max(.01,report.pagedAtlas.medianMs);
        if(report.legacyFullAtlas.medianMs>32)assert(report.improvement>3,'large-atlas GPU stalls must be substantially reduced');
        await page.locator('#game').screenshot({path:path.join(out,'supplied-flames.png')});
        assert.deepStrictEqual(report.errors,[]);report.passed=true;
    }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));fs.writeFileSync(path.join(out,'browser-report.json'),JSON.stringify(report,null,2)+'\n');}
}
main().then(()=>console.log(JSON.stringify(report,null,2))).catch(e=>{console.error(e);process.exitCode=1});
