/** Real HTTP/Chromium campaign entry, party input, boss rendering and rescue. */
'use strict';
const assert=require('assert'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright'),{startServer}=require('../server');
const out=path.resolve('output/qa/phantom-guardian');fs.mkdirSync(out,{recursive:true});
const report={passed:false,checks:[],errors:[],screenshots:[]};
async function main(){
    const server=startServer({port:0,host:'127.0.0.1',nativeOnly:true,open:false,log:()=>{}});
    await new Promise(r=>server.once('listening',r));
    const browser=await chromium.launch({headless:true,...(process.env.SCAR_BROWSER_PATH?{executablePath:process.env.SCAR_BROWSER_PATH}:{})});
    try{
        const page=await browser.newPage({viewport:{width:1100,height:720},hasTouch:true});page.setDefaultTimeout(20000);
        page.on('pageerror',e=>report.errors.push(String(e)));
        await page.goto(`http://127.0.0.1:${server.address().port}/?nointro&stage=z3_act2`);
        await page.waitForFunction(()=>window.sonicGame?.scarSheetLoaded);
        await page.evaluate(()=>{
            const g=sonicGame;g.titleCard=null;g.fadeAlpha=0;g.stageTime=65;
            g.player.score=18000;g.player.lives=6;g.player.shield=true;g.player.rings=25;g.player.swapCharacter();
            const s=g.terrain.goalPost;g.player.place(s.x-5,0,s.y);g.player.gsp=6;
        });
        await page.waitForFunction(()=>sonicGame.terrain.goalPost.spinning);
        await page.evaluate(()=>{sonicGame.terrain.goalPost.spinTimer=1;});
        await page.waitForFunction(()=>!!sonicGame.actClear);
        await page.evaluate(()=>{sonicGame.updateActClear(1,true);sonicGame.updateActClear(1,true);});
        await page.waitForFunction(()=>sonicGame.stageName==='z3_act3');
        assert(await page.evaluate(()=>sonicGame.player.lives===6&&sonicGame.player.shield&&sonicGame.player.score>18000&&sonicGame.player.rings===0&&sonicGame.player.character==='rosie'));
        report.checks.push('actual Act 2 sign/tally/fade enters Act 3 with score, lives, shield and selected character');
        await page.evaluate(()=>{sonicGame.gotoCheckpoint(0);});
        await page.keyboard.down('ArrowRight');await page.waitForFunction(()=>sonicGame.player.x>240);await page.keyboard.up('ArrowRight');
        await page.keyboard.down('KeyE');await page.waitForFunction(()=>sonicGame.player.character==='scar');
        await page.waitForTimeout(150);assert(await page.evaluate(()=>sonicGame.player.character==='scar'));
        await page.keyboard.up('KeyE');await page.keyboard.press('KeyE');await page.waitForFunction(()=>sonicGame.player.character==='rosie');
        await page.locator('#btn-swap').click();await page.waitForFunction(()=>sonicGame.player.character==='scar');
        report.checks.push('keyboard E toggles once per press; on-screen swap reverses both party roles');
        await page.evaluate(()=>{
            const g=sonicGame;g.gotoCheckpoint(1);g.player.place(1800,0,560);g.player.invulnTimer=10000;
            window.phantomQA={
                run(seconds,input={},stop=()=>false){for(let i=0;i<seconds*60;i++){g.player.update(typeof input==='function'?input(i):input,1/60);if(stop())return true;}return false;},
                wait(state){g.player.place(1540,0,560);g.player.invulnTimer=10000;return this.run(12,{},()=>g.terrain.boss.state===state);},
                hit(x,y,speed,stop){g.player.place(x,0,y);g.player.gsp=speed;g.player.invulnTimer=10000;return this.run(2,i=>({right:speed>0,jumpPressed:i===0,jumpHeld:true}),stop);}
            };
            phantomQA.run(2,{},()=>g.terrain.boss.state==='guard');g.player.place(1820,0,560);g.player.invulnTimer=0;g.player.shield=false;g.snapCamera();g.render();
        });
        await page.waitForFunction(()=>document.images.length>=0&&ScarSpriteModelData.celAtlasSha256);
        await page.waitForTimeout(250);
        await page.locator('#game').screenshot({path:path.join(out,'phase-1-guardian.png')});report.screenshots.push('phase-1-guardian.png');
        await page.keyboard.press('KeyP');await page.waitForFunction(()=>sonicGame.paused);
        const frozen=await page.evaluate(()=>sonicGame.terrain.boss.age);await page.waitForTimeout(200);
        assert.strictEqual(await page.evaluate(()=>sonicGame.terrain.boss.age),frozen);
        await page.keyboard.press('KeyP');await page.waitForFunction(()=>!sonicGame.paused);
        report.checks.push('pause freezes the encounter in the real animation scheduler');
        assert(await page.evaluate(()=>{
            const g=sonicGame,b=g.terrain.boss,q=phantomQA;g.paused=true;q.wait('guard');
            for(let i=0;i<8&&b.state!=='sink';i++){
                if(!['guard','recover'].includes(b.state))q.wait('guard');
                const hits=b.hits;if(!q.hit(b.x-95,560,6,()=>b.hits>hits))return false;q.run(.6,{},()=>b.state==='sink');
            }
            if(b.state!=='sink')return false;q.wait('giantGuard');g.player.place(2240,0,560);g.player.invulnTimer=0;g.snapCamera();g.paused=false;g.render();return b.phase===2;
        }));
        await page.locator('#game').screenshot({path:path.join(out,'phase-2-giant.png')});report.screenshots.push('phase-2-giant.png');
        assert(await page.evaluate(()=>{
            const g=sonicGame,b=g.terrain.boss,q=phantomQA;g.paused=true;
            if(!q.wait('giantOpen')||!q.hit(b.fistX-80,560,5,()=>b.state==='core'))return false;
            g.player.place(2340,0,476);g.player.swapCharacter();g.player.invulnTimer=0;g.snapCamera();g.paused=false;g.render();return true;
        }));
        await page.locator('#game').screenshot({path:path.join(out,'ruby-exposed-rosie.png')});report.screenshots.push('ruby-exposed-rosie.png');
        assert(await page.evaluate(()=>{
            const g=sonicGame,b=g.terrain.boss,q=phantomQA;g.paused=true;
            for(let i=0;i<4;i++){
                if(b.state!=='core'){if(!q.wait('giantOpen')||!q.hit(b.fistX-80,560,5,()=>b.state==='core'))return false;}
                const hp=b.hp;if(!q.hit(2340,476,4,()=>b.hp<hp))return false;
                g.player.swapCharacter();
            }
            if(!b.defeated)return false;
            g.player.x=g.terrain.capsule.x;g.player.y=g.terrain.capsule.y-130;g.player.xsp=g.player.gsp=0;g.player.ysp=2;
            g.player.curl();g.player.state=SonicEngine.STATE.AIRBORNE;
            const rescued=q.run(5,{},()=>g.terrain.capsule.cleared);g.snapCamera();g.render();return rescued&&g.terrain.animals.length>0;
        }));
        report.checks.push('real Player jump physics knocks Guardian into sand, hits giant fist/Ruby four times with swapped roles, and clears the ordinary rescue capsule');
        for(const cp of [0,1])for(const era of ['past','present','good_future'])await page.evaluate(({cp,era})=>{sonicGame.gotoCheckpoint(cp);sonicGame.terrain.timeEra=era;sonicGame.render();},{cp,era});
        report.checks.push('both checkpoints and all eras render');
        assert.deepStrictEqual(report.errors,[]);report.passed=true;
    }finally{await browser.close();await new Promise(r=>server.close(r));fs.writeFileSync(path.join(out,'browser-report.json'),JSON.stringify(report,null,2)+'\n');}
}
main().then(()=>console.log(JSON.stringify(report,null,2))).catch(e=>{console.error(e);process.exitCode=1;});
