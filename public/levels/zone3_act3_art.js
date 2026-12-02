/** Cel-lit sandstone temple, source-derived bosses and clear combat cues. */
(function(root){
    'use strict';
    const TAU=Math.PI*2,mod=(n,d)=>((n%d)+d)%d;
    const skies=[['#182c60','#95639d','#ffd2a2'],['#493465','#c4779a','#ffdfab'],
        ['#101d42','#405f92','#9ac8cf'],['#244b70','#8a9ca3','#fff0bf']];
    function poly(c,p,col,outline=true){
        c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath();
        c.fillStyle=col;c.fill();if(outline){c.strokeStyle='#302943';c.lineWidth=2;c.stroke();}
    }
    function line(c,p,col,w=2){c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.strokeStyle=col;c.lineWidth=w;c.stroke();}
    function crystal(c,x,y,w,h){
        poly(c,[[x,y],[x-w/2,y+h*.25],[x-w/2,y+h*.8],[x,y+h],[x+w/2,y+h*.8],[x+w/2,y+h*.25]],'#8c337d');
        poly(c,[[x,y],[x-w*.26,y+h*.29],[x,y+h*.86],[x+w*.27,y+h*.29]],'#f777d9');
        poly(c,[[x-w/2,y+h*.25],[x-w*.26,y+h*.29],[x,y+h*.86],[x-w/2,y+h*.8]],'#bf4eab');
        line(c,[[x-2,y+7],[x-w*.18,y+h*.3],[x-2,y+h*.6]],'#ffd5fa',2);
    }
    function road(c,s,g,main){
        const x0=Math.max(s.x0,g.view.x0-25),x1=Math.min(s.x1,g.view.x1+25);if(x1<=x0)return;
        const points=[];for(let x=x0;x<x1;x+=12)points.push([x,s.f(x)]);points.push([x1,s.f(x1)]);
        const depth=main?Math.max(280,g.view.y1-560+20):s.thickness||32;
        const back=points.slice().reverse().map(p=>[p[0]+24,p[1]-18]);
        poly(c,points.concat(back),'#ffdf9f');
        poly(c,points.concat(points.slice().reverse().map(p=>[p[0],p[1]+depth])),'#b77d65');
        // Masonry stripes share the exact front surface; decorative depth stays behind it.
        c.save();c.beginPath();c.moveTo(...points[0]);for(const p of points)c.lineTo(...p);
        c.lineTo(x1,s.f(x1)+depth);c.lineTo(x0,s.f(x0)+depth);c.closePath();c.clip();
        for(let row=0;row<Math.ceil(depth/30);row++){
            const y=560+row*30;
            c.fillStyle=row%2?'#cb956e':'#ad6f62';c.fillRect(x0,y+1,x1-x0,28);
            for(let x=Math.floor(x0/80)*80-(row%2)*40;x<x1;x+=80){
                line(c,[[x,y+1],[x,y+28]],'#734a57',2);
                if(mod(x/40+row,5)===0){c.fillStyle='#48b8ba';c.fillRect(x+23,y+9,28,11);}
            }
            line(c,[[x0,y+2],[x1,y+2]],'#eab88a',2);
        }c.restore();
        line(c,points,'#302943',5);line(c,points.map(p=>[p[0],p[1]+3]),'#f7d89c',2);
    }
    let sheet=null,ready=false;
    if(typeof root.Image==='function'){
        sheet=new root.Image();sheet.onload=()=>{ready=true;};sheet.onerror=()=>{ready=false;};sheet.src='assets/phantom_boss.png';
    }
    function sprite(c,g,name,x,y,scale=1,flip=false){
        const f=root.PhantomBossData?.[name]?.atlasRect;if(!ready||!f)return false;
        c.save();c.translate(Math.round(x),Math.round(y));if(flip)c.scale(-1,1);c.imageSmoothingEnabled=false;
        g.drawModelSprite(c,sheet,f.x,f.y,f.w,f.h,-f.w*scale/2,-f.h*scale,f.w*scale,f.h*scale);c.restore();return true;
    }
    function shadow(c,x,y,w){c.fillStyle='rgba(33,25,48,.32)';c.beginPath();c.ellipse(x,y,w,9,0,0,TAU);c.fill();}
    const Art={
        drawBackground(c,g){
            const colors=root.SonicEngine.skyColors(skies,g.player.x/g.terrain.endX,g.terrain.clock,g.terrain.timeEra);
            const sky=c.createLinearGradient(0,0,0,g.H);colors.forEach((v,i)=>sky.addColorStop(i/2,v));c.fillStyle=sky;c.fillRect(0,0,g.W,g.H);
            const moonX=g.W*.78-g.camX*.015,moonY=g.H*.19;
            c.fillStyle='#ffe9bf';c.beginPath();c.arc(moonX,moonY,35,0,TAU);c.fill();
            line(c,[[0,g.H*.48],[g.W,g.H*.48]],'rgba(255,218,188,.15)',2);
            for(let layer=0;layer<3;layer++)for(let i=0;i<9;i++){
                const x=mod(i*225-g.camX*(.045+layer*.055),g.W+300)-150;
                const y=g.H*(.73+layer*.085)-g.camY*.05,h=65+mod(i*71,80);
                poly(c,[[x,y],[x+95,y-h],[x+190,y]],['#665781','#66536f','#71566d'][layer],false);
                poly(c,[[x+95,y-h],[x+128,y],[x+190,y]],['#494766','#4d435e','#544354'][layer],false);
            }
            if(g.terrain.boss?.phase===2){c.fillStyle='rgba(255,40,196,.07)';c.fillRect(0,0,g.W,g.H);}
        },
        drawBack(c,g){
            const z=g.terrain.z3a3;
            for(let x=Math.floor(g.view.x0/360)*360;x<g.view.x1+120;x+=360){
                const y=560,h=245+mod(x/360,3)*45;
                poly(c,[[x-34,y],[x-34,y-h],[x+22,y-h-18],[x+42,y-h],[x+42,y]],'#65485e');
                poly(c,[[x-34,y-h],[x+22,y-h-18],[x+42,y-h],[x-14,y-h+11]],'#f4c99b');
                c.fillStyle='#ca9b7e';c.fillRect(x-29,y-h+4,20,h-4);
                c.fillStyle='#8e6b70';c.fillRect(x-6,y-h+4,30,h-4);
                for(let yy=y-h+30;yy<y;yy+=36)line(c,[[x-28,yy],[x+35,yy]],'#433650',2);
                crystal(c,x+6,y-h+48,26,80);
            }
            for(const s of [z.upper,z.middle,...z.ledges])for(const x of [s.x0+26,s.x1-26]){
                poly(c,[[x-16,s.f(x)+20],[x+19,s.f(x)+6],[x+19,560],[x-16,560]],'#79586a');
                line(c,[[x-13,s.f(x)+25],[x-13,555]],'#eac095',5);
            }
        },
        drawTerrain(c,g){const z=g.terrain.z3a3;road(c,z.main,g,true);for(const s of [z.upper,z.middle,...z.ledges])road(c,s,g,false);},
        drawFront(c,g){
            const b=g.terrain.boss,x0=b.sandLeft,x1=b.sandRight;
            if(b.active&&!b.defeated)for(const x of [b.left,b.right]){
                c.fillStyle='#332b49';c.fillRect(x-8,b.floorY-280,16,280);
                c.fillStyle='#ee76d7';c.fillRect(x-3,b.floorY-277,6,277);
                for(let y=b.floorY-265;y<b.floorY;y+=24)line(c,[[x-10,y],[x+10,y]],'#ffe6a4',3);
            }
            poly(c,[[x0,560],[x0+24,542],[x1+24,542],[x1,560]],'#ffe391');
            c.fillStyle='#dfa75a';c.fillRect(x0,560,x1-x0,10);
            for(let i=0;i<5;i++){
                c.strokeStyle=i%2?'#f68dcb':'#9c6c70';c.lineWidth=2;c.beginPath();
                c.ellipse((x0+x1)/2,557,12+i*13,2+i*.6,Math.sin(g.terrain.clock*.03)*.05,0,TAU);c.stroke();
            }
            for(const x of [x0-18,x1+18]){crystal(c,x,504,18,52);}
            for(const [x,y,label] of [[1280,560,'E: SCAR ↔ ROSEY'],[2250,476,'JUMP TO THE RUBY →'],[2720,476,'← RUBY'],[3020,560,'RESCUE →']]){
                if(x<g.view.x0-140||x>g.view.x1+140)continue;
                c.fillStyle='#322b49';c.fillRect(x-76,y-73,152,27);c.strokeStyle='#f2d29a';c.lineWidth=2;c.strokeRect(x-76,y-73,152,27);
                line(c,[[x-55,y-46],[x-55,y]],'#cfac80',5);c.fillStyle='#c1fff5';c.font='bold 10px monospace';c.textAlign='center';c.fillText(label,x,y-55);
            }
            // Contact shadows for both party members, anchored to the actual floor.
            for(const p of [g.player,g.player.companion])if(p&&p.y<560)shadow(c,p.x,560,Math.max(7,19-(560-p.y)*.025));
        },
        drawBoss(c,b,g){
            if(!b||b.defeated){for(const e of b?.effects||[]){c.fillStyle=e.color;c.fillRect(e.x-2,e.y-2,4,4);}return;}
            c.save();if(b.flashTimer>0&&Math.floor(b.flashTimer/4)%2)c.globalAlpha=.5;
            shadow(c,b.x,b.floorY,b.phase===1?36:100);
            if(b.phase===1){
                // Sand occludes the sinking body, while sprite geometry stays unchanged.
                c.save();c.beginPath();c.rect(b.left,-500,b.right-b.left,b.floorY+500);c.clip();
                const frame=b.state==='jump'?3:b.state==='warn'?4:b.state==='knock'?2:Math.floor(b.age/12)%2;
                if(!sprite(c,g,'guardian'+frame,b.x,b.y,1.25,b.facing===1)){
                    poly(c,[[b.x-30,b.y],[b.x-35,b.y-78],[b.x,b.y-110],[b.x+30,b.y-75],[b.x+28,b.y]],'#c6ae7b');
                    c.fillStyle='#fff3b5';c.fillRect(b.x-15,b.y-84,30,9);
                }c.restore();
                if(b.state==='warn'){c.strokeStyle='#ffcf57';c.lineWidth=3;c.beginPath();c.ellipse(b.x,b.floorY-2,55,8,0,0,TAU);c.stroke();}
            }else{
                const scale=b.state==='transform'?1.1+Math.min(1,b.stateAge/120)*.75:1.85;
                if(!sprite(c,g,b.state==='core'?'golemOpen':'golem',b.x,b.y,scale)){
                    poly(c,[[b.x-75,b.y],[b.x-84,b.y-245],[b.x,b.y-370],[b.x+84,b.y-245],[b.x+75,b.y]],'#e5ab42');
                    c.fillStyle='#75435b';c.fillRect(b.x-38,b.y-255,76,90);
                }
                if(['slamWarn','slam','giantOpen','core'].includes(b.state)){
                    const fistY=b.state==='slamWarn'?b.floorY-170:b.floorY-7;
                    line(c,[[b.x-55,b.floorY-190],[b.fistX,fistY-20]],'#57364f',28);
                    line(c,[[b.x-55,b.floorY-190],[b.fistX,fistY-20]],'#ffc369',20);
                    if(!sprite(c,g,'fist',b.fistX,fistY,1.05)){c.fillStyle='#e9af4e';c.fillRect(b.fistX-42,fistY-55,84,55);}
                    if(b.state==='giantOpen'){c.strokeStyle='#84fff0';c.lineWidth=3;c.strokeRect(b.fistX-57,fistY-68,114,70);}
                }
                if(b.state==='core'||b.state==='transform'){
                    const ry=b.floorY-145;crystal(c,b.x,ry-33,45,66);
                    sprite(c,g,'ruby',b.x,ry+26,.14);
                    c.strokeStyle='#ffc0f6';c.lineWidth=3;c.beginPath();c.arc(b.x,ry,39+Math.sin(b.age*.12)*3,0,TAU);c.stroke();
                }
            }
            c.restore();
            if(b.state==='slamWarn'){
                const a=.5+Math.sin(b.age*.3)*.25;c.fillStyle=`rgba(255,78,128,${a})`;c.fillRect(b.aimX-58,b.floorY-5,116,5);
                line(c,[[b.aimX-40,b.floorY-35],[b.aimX,b.floorY-8],[b.aimX+40,b.floorY-35]],'#fff3ad',3);
            }
            for(const w of b.shockwaves){poly(c,[[w.x-14,w.y+7],[w.x-6,w.y-12],[w.x+2,w.y-4],[w.x+13,w.y+7]],'#ffcf77');}
            for(const e of b.effects){c.fillStyle=e.color;c.fillRect(e.x-2,e.y-2,4,4);}
        },
        drawHUD(c,g){
            if(g.titleCard||g.actClear)return;
            const b=g.terrain.boss,w=Math.min(g.W-24,610),x=(g.W-w)/2,y=g.H-92;
            c.save();c.fillStyle='rgba(28,24,47,.93)';c.fillRect(x,y,w,56);c.strokeStyle='#cf9bb7';c.lineWidth=2;c.strokeRect(x,y,w,56);
            c.textAlign='center';c.fillStyle='#ffda97';c.font='bold 11px monospace';
            c.fillText(b.phase===1?'PHANTOM GUARDIAN · PHASE 1':'PHANTOM GUARDIAN · GIANT FORM',g.W/2,y+15);
            c.fillStyle='#c8fff5';c.font='10px monospace';c.fillText(root.PhantomGuardianBoss.hint(b),g.W/2,y+33);
            if(b.phase===2)for(let i=0;i<4;i++){c.fillStyle=i<b.hp?'#f653ce':'#51405c';c.fillRect(g.W/2-37+i*20,y+41,14,7);}
            else{c.fillStyle='#f7b4ea';c.fillText('E: SWITCH CHARACTER',g.W/2,y+48);}c.restore();
        }
    };
    root.PhantomGuardianArt=Art;if(typeof module==='object'&&module.exports)module.exports=Art;
})(typeof window!=='undefined'?window:globalThis);
