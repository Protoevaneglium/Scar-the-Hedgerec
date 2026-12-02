/** Pack the owner's intact reference sheets into native, color-keyed boss crops. */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),sharp=require('sharp');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'public/assets/phantom_boss_sources');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
async function build(){
    const m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')),sources={};
    for(const [id,s] of Object.entries(m.sources)){
        const bytes=fs.readFileSync(path.join(dir,s.file));
        if(hash(bytes)!==s.sha256)throw Error('Source changed: '+id);
        const raw=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
        sources[id]={...raw,keys:new Set(s.transparentColors.map(c=>c.join(',')))};
    }
    let x=2,height=0;const pieces=[];
    for(const [name,f] of Object.entries(m.frames)){
        const s=sources[f.source],r=f.sourceRect,pixels=Buffer.alloc(r.w*r.h*4);
        if(r.x<0||r.y<0||r.x+r.w>s.info.width||r.y+r.h>s.info.height)throw Error('Invalid crop '+name);
        for(let y=0;y<r.h;y++)for(let xx=0;xx<r.w;xx++){
            const at=((y+r.y)*s.info.width+xx+r.x)*4,to=(y*r.w+xx)*4;
            if(!s.keys.has(Array.from(s.data.subarray(at,at+3)).join(',')))s.data.copy(pixels,to,at,at+4);
        }
        if(f.componentSeed){
            // The event icon has a separate decorative border. Keep the actual
            // Ruby's connected pixels, preserving their exact original RGBA.
            const seen=new Uint8Array(r.w*r.h),queue=[f.componentSeed.y*r.w+f.componentSeed.x];
            seen[queue[0]]=1;
            for(let i=0;i<queue.length;i++){
                const k=queue[i],xx=k%r.w,y=Math.floor(k/r.w);
                for(const next of [xx>0?k-1:-1,xx<r.w-1?k+1:-1,y>0?k-r.w:-1,y<r.h-1?k+r.w:-1]){
                    if(next>=0&&!seen[next]&&pixels[next*4+3]){seen[next]=1;queue.push(next);}
                }
            }
            for(let i=0;i<seen.length;i++)if(!seen[i])pixels.fill(0,i*4,i*4+4);
        }
        f.atlasRect={x,y:2,w:r.w,h:r.h};f.pixelSha256=hash(pixels);
        pieces.push({input:pixels,raw:{width:r.w,height:r.h,channels:4},left:x,top:2});
        x+=r.w+4;height=Math.max(height,r.h+4);
    }
    const png=await sharp({create:{width:x,height,channels:4,background:'#00000000'}}).composite(pieces).png().toBuffer();
    fs.writeFileSync(path.join(root,'public/assets/phantom_boss.png'),png);
    m.atlasSha256=hash(png);fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(m,null,2)+'\n');
    fs.writeFileSync(path.join(root,'public/levels/phantom_boss_data.js'),
        '/* Generated native crops; original sheets and credits preserved in phantom_boss_sources. */\n(function(r){r.PhantomBossData='+JSON.stringify(m.frames)+';})(typeof window!=="undefined"?window:globalThis);\n');
    console.log('Built Phantom Guardian atlas: '+pieces.length+' source crops');
}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={build};
