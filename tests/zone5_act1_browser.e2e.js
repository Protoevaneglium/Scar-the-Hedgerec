'use strict';
const assert=require('assert'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright'), {startServer}=require('../server');
const controls=require('./helpers/magma_controls');
const {pathToFileURL}=require('url');
async function roseyFrames(page){
    await page.waitForFunction(()=>window.RosieArt?.loaded||window.RosieArt?.failed);
    return page.evaluate(()=>{
        if(!RosieArt.loaded)throw new Error('Rosey fell back to the placeholder on '+location.protocol);
        const canvas=document.createElement('canvas');
        canvas.width=48;canvas.height=52;
        const ctx=canvas.getContext('2d');
        return ['idle','walk','hop','hug'].map(state=>{
            ctx.clearRect(0,0,48,52);
            if(!RosieArt.draw(ctx,24,48,0,{state,facing:1}))throw new Error('Missing '+state);
            return canvas.toDataURL();
        });
    });
}
const out=path.resolve('output/qa/magma-coil');
fs.mkdirSync(out,{recursive:true});
async function main(){
    const server=startServer({port:0,host:'127.0.0.1',nativeOnly:true,open:false,log:()=>{}});
    await new Promise(r=>server.once('listening',r));
    let browser,page;
    const errors=[];
    const shot=async name=>page.locator('#game').screenshot({path:path.join(out,name+'.png')});
    try{
        browser=await chromium.launch({headless:true,executablePath:process.env.SCAR_BROWSER_PATH||undefined});
        page=await browser.newPage({viewport:{width:1100,height:720},hasTouch:true});
        page.setDefaultTimeout(15000);
        page.on('pageerror',e=>errors.push(String(e)));
        await page.goto('http://127.0.0.1:'+server.address().port+'/?nointro&stage=z4_act3');
        await page.waitForFunction(()=>window.sonicGame?.scarSheetLoaded);
        await page.evaluate(()=>{
            const g=sonicGame,t=g.terrain;
            g.titleCard=null;g.fadeAlpha=0;g.stageTime=80;

            Object.assign(g.player,{lives:5,score:18000,shield:true,rings:12});
            g.player.place(t.capsule.x,0,t.capsule.y-77); t.boss.defeated=true;
        });
        await page.waitForFunction(()=>!!sonicGame.actClear);
        await page.evaluate(()=>{sonicGame.updateActClear(1,true);sonicGame.updateActClear(1,true);});
        await page.waitForFunction(()=>sonicGame.stageName==='z5_act1');
        const servedFrames=await roseyFrames(page);
        assert(await page.evaluate(()=>sonicGame.player.lives===5&&sonicGame.player.shield&&sonicGame.player.score>18000&&!sonicGame.player.rings));
        await page.evaluate(()=>{const g=sonicGame;g.titleCard=null;g.fadeAlpha=0;});
        await page.keyboard.press('KeyE');
        await page.waitForFunction(()=>sonicGame.player.character==='rosie');
        await page.locator('#btn-swap').tap();
        await page.waitForFunction(()=>sonicGame.player.character==='scar');
        await page.keyboard.down('ArrowRight');
        await page.waitForFunction(()=>sonicGame.player.x>250);
        await page.keyboard.up('ArrowRight');
        await shot('entrance');
        for(const [name,x,y] of [['loop',1240,3760],['works',10530,2672],['crystals',14400,1370],['sunrise',19650,560]]){
            await page.evaluate(([x,y])=>{const g=sonicGame;g.player.place(x,0,y);g.snapCamera();},[x,y]);
            await shot(name);
        }
        await page.evaluate(()=>{
            const g=sonicGame; g.gotoCheckpoint(1); g.titleCard=null; g.fadeAlpha=0; g.player.place(3200,0,3760);
        });
        await page.waitForFunction(()=>sonicGame.terrain.coil.active?.age>250);
        await page.keyboard.press('KeyP'); await page.waitForFunction(()=>sonicGame.paused);
        const y=await page.evaluate(()=>sonicGame.terrain.coil.active.surface);
        await page.waitForTimeout(180);
        assert.strictEqual(await page.evaluate(()=>sonicGame.terrain.coil.active.surface),y);
        await page.keyboard.press('KeyP');await page.waitForFunction(()=>!sonicGame.paused);
        await shot('pursuit');
        // Advance the actual keyboard listener and Player at fixed 60 Hz, capturing
        // unposed frames from the journey. Keep screenshot encoding outside simulation.
        const route=await page.evaluate(source=>{
            const choose=(0,eval)('('+source+')'), g=sonicGame;
            g.loadStage('z5_act1',{skipTitleCard:true,skipFade:true});
            const p=g.player, t=g.terrain, held=new Set(), images={};
            let deaths=0;
            p.events.deathStart=()=>deaths++;
            function press(code,down) {
                if(held.has(code)===down)return;
                if(down)held.add(code);else held.delete(code);
                window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}));
            }
            let i=0;
            for(;i<6000&&!deaths&&!t.goalPost.cleared;i++){
                const input=choose(p);
                press('ArrowRight',!!input.right);press('ArrowLeft',!!input.left);
                if(input.jumpPressed)press('Space',false);
                press('Space',!!input.jumpPressed||(!p.grounded&&held.has('Space')));
                p.update(g.input.snapshot(),1/60);g.input.endFrame();g.updateCamera(1/60);
                g.stageTime=i/60;
                const s=t.coil.active;
                if(s&&s.age>s.wait*60&&s.surface<g.camY+g.H-32&&!images[s.x]) {
                    g.render();images[s.x]=document.querySelector('#game').toDataURL().split(',')[1];
                }
            }
            for(const code of held)press(code,false);
            return {deaths,images,done:t.goalPost.cleared,seconds:i/60,x:p.x,y:p.y};
        },controls.toString());
        for(const [name,bytes] of Object.entries(route.images))
            fs.writeFileSync(path.join(out,'escape-'+name+'.png'),Buffer.from(bytes,'base64'));
        delete route.images;
        console.log(route);
        assert(route.done&&!route.deaths);
        // Opening the HTML directly gives local images opaque origins in Chrome.
        const local=pathToFileURL(path.resolve(__dirname,'../public/index.html'));
        local.search='?nointro&stage=z5_act1';
        await page.goto(local.href);
        assert.deepStrictEqual(await roseyFrames(page),servedFrames,'local and served sprites must match');
        await page.waitForFunction(()=>window.sonicGame?.player.companion?.character==='rosie'&&!sonicGame.titleCard);
        await shot('local-rosey-follower');
        await page.keyboard.press('KeyE');
        await page.waitForFunction(()=>sonicGame.player.character==='rosie');
        await shot('local-rosey-playable');
        await page.keyboard.press('KeyE');
        await page.waitForFunction(()=>sonicGame.player.character==='scar');
        console.log('Direct file launch matches served Rosey frames and swaps both ways');
        assert.deepStrictEqual(errors,[]);
    }catch(e){if(page)await shot('failure').catch(()=>{});throw e;}
    finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
main().then(()=>console.log('Magma Coil browser passed')).catch(e=>{console.error(e);process.exitCode=1;});
