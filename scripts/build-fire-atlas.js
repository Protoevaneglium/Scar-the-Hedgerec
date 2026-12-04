/** Extract the owner's supplied Angel Island flames; no invented replacement pixels. */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),sharp=require('sharp');
const root=path.resolve(__dirname,'..'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const green=(r,g,b)=>g>r*1.15&&g>b*1.15;
async function build(){
    const folder=path.join(root,'public/assets/fire_sources'),source=fs.readFileSync(path.join(folder,'angel_island_burning_objects.jpg'));
    const {data,info}=await sharp(source).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const decoded=await sharp(data,{raw:{width:info.width,height:info.height,channels:4}}).png().toBuffer();
    fs.writeFileSync(path.join(folder,'decoded-source.png'),decoded);
    const frames={},pixels=Buffer.alloc(16*28*44*4),width=16*28,height=44;
    const groups=[['general_round',282],['general_tall',322],['boss_round',404],['boss_tall',444]];
    let n=0;
    for(const [group,y] of groups)for(let index=0;index<4;index++,n++){
        const x=[1073,1101,1129,1157][index],w=24,h=40,raw=Buffer.alloc(w*h*4);
        let x0=w,y0=h,x1=-1,y1=-1;
        for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
            const at=((y+yy)*info.width+x+xx)*4,to=(yy*w+xx)*4;
            if(green(data[at],data[at+1],data[at+2]))continue;
            data.copy(raw,to,at,at+4);x0=Math.min(x0,xx);x1=Math.max(x1,xx);y0=Math.min(y0,yy);y1=Math.max(y1,yy);
        }
        if(x1<x0)throw new Error('Empty flame crop: '+group+index);
        for(let yy=0;yy<h;yy++)raw.copy(pixels,((yy+2)*width+n*28+2)*4,yy*w*4,(yy+1)*w*4);
        frames[group+'_'+index]={sourceRect:{x,y,w,h},atlasRect:{x:n*28+2,y:2,w,h},
            visibleRect:{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1},pixelSha256:hash(raw)};
    }
    const atlas=await sharp(pixels,{raw:{width,height,channels:4}}).png({compressionLevel:9}).toBuffer();
    fs.writeFileSync(path.join(root,'public/assets/cinder_fire.png'),atlas);
    const manifest={version:1,source:{file:'assets/fire_sources/angel_island_burning_objects.jpg',format:'jpeg',width:info.width,height:info.height,sha256:hash(source),
        decodedFile:'assets/fire_sources/decoded-source.png',decodedSha256:hash(decoded)},
        transparency:{rule:'g > r * 1.15 && g > b * 1.15',note:'The supplied file is JPEG-encoded despite its original .png filename. Only green-dominant background pixels become transparent; retained RGB pixels are unchanged.'},
        atlas:{file:'assets/cinder_fire.png',width,height,sha256:hash(atlas)},frames};
    fs.writeFileSync(path.join(folder,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
    fs.writeFileSync(path.join(root,'public/levels/cinder_fire_data.js'),'/* Generated native crops from the supplied Angel Island sheet. */\n(function(root){root.CinderFireData='+JSON.stringify(manifest)+';})(typeof window!=="undefined"?window:globalThis);\n');
    console.log(JSON.stringify({frames:n,width,height,sourceSha256:manifest.source.sha256,atlasSha256:manifest.atlas.sha256}));
    return manifest;
}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1});
module.exports={build,green};
