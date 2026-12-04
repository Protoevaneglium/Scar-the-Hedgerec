/** Deterministic 3D relief from the existing sprite silhouettes and colors; no replacement designs. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm');
const sharp = require('sharp');
const ROOT = path.resolve(__dirname, '..'), SCALE = 3, PAD = 6, WIDTH = 1536;
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
function tables() {
    const html = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8');
    const get = name => vm.runInNewContext('(' + html.match(new RegExp('const '+name+' = ([\\s\\S]*?\\n[\\]}]);'))[1] + ')');
    return { scar: get('SCAR_FRAMES'), enemies: get('ENEMY_FRAMES'), common: get('COMMON_SPRITES'),
        objects: require('../public/sonic-engine').PALMTREE_SPRITES };
}
function renderRelief(pixels, w, h, cel = false) {
    const W=(w+2*PAD)*SCALE,H=(h+2*PAD)*SCALE,out=Buffer.alloc(W*H*4);
    const distances=new Float32Array(w*h), heights=new Float32Array(w*h);
    const opaque=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&pixels[(y*w+x)*4+3]>100;
    // Distance-to-silhouette produces a rounded volume rather than a flat offset copy.
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=y*w+x;if(!opaque(x,y))continue;
        let d=7;
        for(let yy=-6;yy<=6;yy++)for(let xx=-6;xx<=6;xx++)
            if(!opaque(x+xx,y+yy))d=Math.min(d,Math.hypot(xx,yy));
        distances[i]=d;heights[i]=1.1+Math.sqrt(Math.min(6,d)) * 1.65;
    }
    function paint(x,y,z,r,g,b,a,light){
        if(cel)light=light<.68?.5:light<.96?.82:1.15;
        const px=Math.round((PAD+x+z*.62)*SCALE),py=Math.round((PAD+y-z*.46)*SCALE);
        for(let yy=0;yy<SCALE;yy++)for(let xx=0;xx<SCALE;xx++){
            const X=px+xx,Y=py+yy;if(X<0||Y<0||X>=W||Y>=H)continue;
            const n=(Y*W+X)*4;
            out[n]=Math.max(0,Math.min(255,Math.round(r*light)));
            out[n+1]=Math.max(0,Math.min(255,Math.round(g*light)));
            out[n+2]=Math.max(0,Math.min(255,Math.round(b*light)));
            out[n+3]=a;
        }
    }
    // Back-to-front slices project actual (x,y,z) volume using a fixed oblique camera.
    for(let z=5.2;z>=0;z-=.25)for(let y=0;y<h;y++)for(let x=w-1;x>=0;x--){
        const i=y*w+x,k=i*4;if(!opaque(x,y)||z>heights[i])continue;
        paint(x,y,z,pixels[k],pixels[k+1],pixels[k+2],pixels[k+3],.48+.055*z);
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=y*w+x,k=i*4;if(!opaque(x,y))continue;
        const height=(xx,yy)=>opaque(xx,yy)?heights[yy*w+xx]:0;
        const nx=(height(x-1,y)-height(x+1,y))*.34,ny=(height(x,y-1)-height(x,y+1))*.34;
        const diffuse=(-nx*.45-ny*.65+1)/Math.sqrt(nx*nx+ny*ny+1);
        const light=Math.max(.64,Math.min(1.22,.70+diffuse*.38));
        paint(x,y,0,pixels[k],pixels[k+1],pixels[k+2],pixels[k+3],light);
    }
    if(cel){
        // A narrow ink contour around the projected silhouette; source colors and
        // feet anchors remain tied to the native crop. Build-time only.
        const ink=Buffer.from(out);
        for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
            const k=(y*W+x)*4;if(out[k+3])continue;
            if([k-4,k+4,k-W*4,k+W*4].some(i=>out[i+3]>100)){
                ink[k]=25;ink[k+1]=22;ink[k+2]=45;ink[k+3]=255;
            }
        }
        ink.copy(out);
    }
    return { data:out,width:W,height:H,volumePixels:heights.reduce((n,z)=>n+(z>0?1:0),0),maxDepth:heights.reduce((a,b)=>Math.max(a,b),0) };
}
async function build() {
    const t=tables(), rects=new Map(), sources={};
    function collect(file,value){
        if(!value||typeof value!=='object')return;
        if(Number.isFinite(value.w)&&Number.isFinite(value.h)&&Number.isFinite(value.x??value.sx)){
            const r={x:value.x??value.sx,y:value.y??value.sy??0,w:value.w,h:value.h};
            rects.set(file+':'+[r.x,r.y,r.w,r.h].join(','),{file,...r});return;
        }
        for(const item of Object.values(value))collect(file,item);
    }
    collect('scar_sheet.png',t.scar.map(f=>({x:f.sx,y:0,w:48,h:48})));
    collect('enemies.png',t.enemies);
    for(const name of ['rings','bigRings','spikesUp','monitorBox','monitorBroken','checkpointBase','checkpointBlue','checkpointRed',
        'checkpointSpin','springs','goalRobotnik','goalDiag1','goalEdge','goalDiag2','goalSonicTop','goalPostStub',
        'capsuleIdle','capsuleOpen','capsuleBroken'])collect('common_objects.png',t.common[name]);
    collect('palmtree_objects.png',t.objects);
    collect('animals.png',Array.from({length:36},(_,i)=>({x:i%3*32,y:Math.floor(i/3)*32,w:32,h:32})));
    collect('rosie.png',require('../public/levels/rosie').frames);
    const bossManifest=path.join(ROOT,'public/assets/phantom_boss_sources/manifest.json');
    if(fs.existsSync(bossManifest))collect('phantom_boss.png',Object.values(JSON.parse(fs.readFileSync(bossManifest)).frames).map(f=>f.atlasRect));
    for(const file of new Set([...rects.values()].map(r=>r.file))){
        const bytes=fs.readFileSync(path.join(ROOT,'public/assets',file));
        const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
        if(file==='rosie.png')for(let i=0;i<data.length;i+=4){
            if((data[i]===4&&data[i+1]===20&&data[i+2]===83)||(data[i]===6&&data[i+1]===44&&data[i+2]===128))data[i+3]=0;
        }
        sources[file]={data,info,sha256:sha(bytes)};
    }
    let x=0,y=0,row=0;const frames={},layers=[],celLayers=[];
    for(const [key,r] of rects){
        const source=sources[r.file], pixels=Buffer.alloc(r.w*r.h*4);
        for(let yy=0;yy<r.h;yy++)source.data.copy(pixels,yy*r.w*4,((r.y+yy)*source.info.width+r.x)*4,((r.y+yy)*source.info.width+r.x+r.w)*4);
        const model=renderRelief(pixels,r.w,r.h);
        if(x+model.width>WIDTH){x=0;y+=row+3;row=0;}
        frames[key]={x,y,w:model.width,h:model.height,volumePixels:model.volumePixels,maxDepth:model.maxDepth};
        layers.push({input:model.data,raw:{width:model.width,height:model.height,channels:4},left:x,top:y});
        celLayers.push({input:renderRelief(pixels,r.w,r.h,true).data,raw:{width:model.width,height:model.height,channels:4},left:x,top:y});
        x+=model.width+3;row=Math.max(row,model.height);
    }
    const dir=path.join(ROOT,'public/assets/models');fs.mkdirSync(dir,{recursive:true});
    const png=await sharp({create:{width:WIDTH,height:y+row,channels:4,background:'#00000000'}}).composite(layers).png().toBuffer();
    fs.writeFileSync(path.join(dir,'sprite_models.png'),png);
    const celPng=await sharp({create:{width:WIDTH,height:y+row,channels:4,background:'#00000000'}}).composite(celLayers).png().toBuffer();
    fs.writeFileSync(path.join(dir,'sprite_cel.png'),celPng);
    // Small immutable texture pages prevent large-atlas upload/eviction stalls
    // on older integrated GPUs. Every page contains the exact existing pixels.
    const pages=[],frameKeys=Object.keys(frames);let page=null;
    for(let i=0;i<layers.length;i++){
        const layer=layers[i],w=layer.raw.width,h=layer.raw.height;
        if(w>1024||h>1024){
            const dedicated={width:w,height:h,layers:[{...layer,left:0,top:0}],cel:[{...celLayers[i],left:0,top:0}]};
            frames[frameKeys[i]].texture={page:pages.length,x:0,y:0};pages.push(dedicated);continue;
        }
        if(!page){page={width:1024,height:0,x:0,y:0,row:0,layers:[],cel:[]};pages.push(page);}
        if(page.x+w>1024){page.x=0;page.y+=page.row+3;page.row=0;}
        if(page.y+h>1024){page={width:1024,height:0,x:0,y:0,row:0,layers:[],cel:[]};pages.push(page);}
        const at={left:page.x,top:page.y};
        frames[frameKeys[i]].texture={page:pages.indexOf(page),x:at.left,y:at.top};
        page.layers.push({...layer,...at});page.cel.push({...celLayers[i],...at});
        page.x+=w+3;page.row=Math.max(page.row,h);page.height=Math.max(page.height,page.y+h);
    }
    const textures={volume:[],cel:[]};
    for(const [style,key] of [['volume','layers'],['cel','cel']])for(let i=0;i<pages.length;i++){
        const p=pages[i],file=`sprite_${style}_page_${i}.png`;
        const bytes=await sharp({create:{width:p.width,height:p.height,channels:4,background:'#00000000'}}).composite(p[key]).png().toBuffer();
        fs.writeFileSync(path.join(dir,file),bytes);textures[style].push({file:'assets/models/'+file,width:p.width,height:p.height,sha256:sha(bytes)});
    }
    const data={version:1,projection:'orthographic sprite relief; x + 0.62z, y - 0.46z',scale:SCALE,padding:PAD,
        sourceHashes:Object.fromEntries(Object.entries(sources).map(([f,s])=>[f,s.sha256])),atlasSha256:sha(png),celAtlasSha256:sha(celPng),textures,frames};
    fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(data,null,2)+'\n');
    fs.writeFileSync(path.join(ROOT,'public/js/sprite-model-data.js'),'/* Generated by scripts/build-sprite-models.js. */\n'+
        '(function(root){root.ScarSpriteModelData='+JSON.stringify(data)+';})(typeof window!=="undefined"?window:globalThis);\n');
    console.log(`Built ${rects.size} source-derived relief models (${WIDTH}x${y+row}, ${png.length} bytes)`);
}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={renderRelief,build};
