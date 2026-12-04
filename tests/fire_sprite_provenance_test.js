/** Independent pixel checks for the supplied, compressed Angel Island sheet. */
'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert'),crypto=require('crypto');
const {decodePng}=require('./helpers/png_pixels'),{createGameHarness}=require('./helpers/game_harness');
const root=path.join(__dirname,'../public'),m=require('../public/assets/fire_sources/manifest.json');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
async function main(){
    const sourceBytes=fs.readFileSync(path.join(root,m.source.file));
    assert.strictEqual(hash(sourceBytes),'96b0a4e5d15bfa7b4b15404971d93b04b2b9f9136f02280547197c32ac986dfd');
    assert.strictEqual(hash(sourceBytes),m.source.sha256);assert.strictEqual(sourceBytes.readUInt16BE(0),0xffd8);
    const sourcePng=fs.readFileSync(path.join(root,m.source.decodedFile)),atlasPng=fs.readFileSync(path.join(root,m.atlas.file));
    assert.strictEqual(hash(sourcePng),m.source.decodedSha256);assert.strictEqual(hash(atlasPng),m.atlas.sha256);
    const source=decodePng(sourcePng),atlas=decodePng(atlasPng);
    assert.deepStrictEqual([source.width,source.height],[1280,1170]);assert.strictEqual(Object.keys(m.frames).length,16);
    let visible=0;
    for(const [key,f] of Object.entries(m.frames)){
        const r=f.sourceRect,a=f.atlasRect,raw=Buffer.alloc(r.w*r.h*4);let kept=0,transparent=0;
        for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++){
            const at=((r.y+y)*source.width+r.x+x)*4,to=(y*r.w+x)*4;
            const [red,green,blue]=source.data.subarray(at,at+3);
            if(green>red*1.15&&green>blue*1.15)transparent++;
            else{source.data.copy(raw,to,at,at+4);kept++;}
            assert(raw.subarray(to,to+4).equals(atlas.data.subarray(((a.y+y)*atlas.width+a.x+x)*4,((a.y+y)*atlas.width+a.x+x+1)*4)),key+' retained source RGB or transparency changed');
        }
        assert(kept>60&&transparent>60,key+' requires a real flame with clear background');visible+=kept;
        assert.strictEqual(hash(raw),f.pixelSha256);
        for(let y=0;y<atlas.height;y++)assert.strictEqual(atlas.data[(y*atlas.width+a.x-1)*4+3],0,'packing gutter');
    }
    let sharp;try{sharp=require('sharp')}catch{}
    if(sharp){const decoded=await sharp(sourceBytes).ensureAlpha().raw().toBuffer();assert(decoded.equals(source.data),'lossless source PNG must exactly match JPEG decoding');}
    console.log('  PASS original supplied sheet, 16 native crops and '+visible+' retained pixels verified');
    for(const mode of ['complete','missing','delayed']){
        const h=createGameHarness({stage:'z4_act1',deferImages:mode==='delayed',failImages:mode==='missing'?['assets/cinder_fire.png']:[]});
        try{
            const g=h.game,calls=[],original=h.ctx.drawImage;h.ctx.drawImage=(...a)=>{calls.push(a);original(...a)};
            g.gotoCheckpoint(0);g.player.place(1000,0,560);g.snapCamera();g.render();
            if(mode!=='complete')assert(!calls.some(a=>a[0].src==='assets/cinder_fire.png'));
            h.flushImages();calls.length=0;
            for(let frame=0;frame<4;frame++){g.terrain.clock=frame/ .16;g.render();}
            const flames=calls.filter(a=>a[0].src==='assets/cinder_fire.png');
            if(mode==='missing')assert.strictEqual(flames.length,0);
            else{
                assert(flames.length>20,'foreground and city fires must use the supplied atlas');
                const used=new Set();for(const [,x,y,w,h] of flames){
                    const entry=Object.entries(m.frames).find(([,f])=>{const a=f.atlasRect,v=f.visibleRect;return x===a.x+v.x&&y===a.y+v.y&&w===v.w&&h===v.h});
                    assert(entry,'unverified fire crop');used.add(entry[0]);
                }
                for(let i=0;i<4;i++)assert(used.has('general_tall_'+i),'hazard animation frame '+i);
                assert([...used].some(k=>k.startsWith('boss_round_')),'decorative fire uses the red variant');
            }
            assert.strictEqual(h.canvasStats().invalid,0);assert.strictEqual(g.terrain.fireZones.length,18);
            const canvases=h.canvases.length;for(let i=0;i<40;i++)g.render();assert.strictEqual(h.canvases.length,canvases);
        }finally{h.dispose()}
    }
    console.log('  PASS supplied animated flames, safe asset fallback and bounded rendering caches');
}
main().catch(e=>{console.error(e);process.exitCode=1});
