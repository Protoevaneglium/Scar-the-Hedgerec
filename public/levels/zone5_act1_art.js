/** Magma Coil. All scenery is drawn on integer pixel grids in the 2D world. */
(function(root) {
    'use strict';
    const mod=(x,n)=>(x%n+n)%n, round=Math.round, tau=2*Math.PI;
    const palettes=[
        ['#230f32','#a02740','#ff8230'],['#331237','#d02e32','#ffbf47'],
        ['#160f3a','#682457','#e85334'],['#471332','#b42832','#ffac45']
    ];
    function box(c,col,x,y,w,h) {
        c.fillStyle=col; c.fillRect(round(x),round(y),round(w),round(h));
    }
    function blend(a,b,f) {
        return '#'+[1,3,5].map(k=>round(parseInt(a.slice(k,k+2),16)*(1-f)+parseInt(b.slice(k,k+2),16)*f).toString(16).padStart(2,'0')).join('');
    }
    function crystal(c,x,y,h,violet) {
        const colors=violet?['#522f87','#a069fc','#e5beff']:['#095378','#19bcbd','#90fff2'];
        for(let j=0;j<h;j+=4) {
            const w=4+Math.min(16,Math.floor(j/10)*4), a=x+round((h-j)/12)*2;
            box(c,colors[0],a-w/2,y-h+j,w,4);
            box(c,colors[1],a-w/2,y-h+j,w*.55,4);
            if(j<h*.64) box(c,colors[2],a-w/2,y-h+j,3,4);
        }
    }
    function background(c,g) {
        const t=g.terrain.clock, W=g.W,H=g.H, X=g.camX,Y=g.camY;
        const day=Math.min(1,Math.max(0,(g.player.x-18300)/1350));
        const colors=root.SonicEngine.skyColors(palettes,g.player.x/20000,t,g.terrain.timeEra)
            .map((s,i)=>blend(s,['#5383bc','#ffb453','#ffe88a'][i],day));
        for(let i=0;i<24;i++) {
            const col=blend(colors[i<12?0:1],colors[i<12?1:2],(i%12)/12);
            box(c,col,0,i*H/24,W,H/24+1);
        }
        if(day>0) {
            const r=round(day*92);
            for(let j=-r;j<=r;j+=4) {
                const w=round(Math.sqrt(r*r-j*j));
                box(c,'#ffefac',665-w,196+j,w*2,4);
            }
        }
        // Overlapping ridges frame a distant lava sea. Shimmer is confined to the far plane.
        for(let layer=0;layer<2;layer++) for(let x=-8;x<W;x+=8) {
            const u=x+X*(.09+layer*.08);
            const y=H*(.56+.14*layer)+round((Math.sin(u/110)*46+Math.sin(u/39)*27+Math.sin(u/14)*10+Math.sin(t/13+u/24)*3)/6)*6;
            box(c,layer?'#601932':'#9d2939',x,y,8,H-y);
            if(mod(Math.floor(u/8),9)<2) box(c,layer?'#752139':'#ad3336',x,y,8,34);
        }
        for(let y=H-108;y<H;y+=6) {
            box(c,y>H-102?'#c33727':'#ec6130',0,y,W,6);
            for(let k=0;k<5;k++) box(c,'#ff8236',mod(k*223+y*47-X*.12+t*.25,W+60)-60,y,14+mod(y,56),2);
        }
        for(let i=0;i<5;i++) {
            const x=mod(i*286-X*.28,W+470)-240;
            const y=H-130+mod(i*39,74);
            for(let j=0;j<8;j++) {
                const h=round((62+mod(i*23+j*47,106)+Math.sin(Y/180+i)*28)*(1-day*.45));
                box(c,'#38132b',x+j*22,y-h,24,h+220);
                box(c,'#541934',x+j*22,y-h,6,h+100);
                box(c,'#8e2933',x+j*22,y-h,22,4);
            }
            if(day<.9) {
                const x0=x+58;
                box(c,'#852033',x0-6,0,55,y+26);
                box(c,'#de4024',x0,0,42,y+20);
                for(let j=0;j<7;j++) {
                    box(c,j%3?'#f85c26':'#a92429',x0+j*6,0,4,y+12);
                    for(let k=0;k<4;k++) box(c,'#ff993a',x0+j*6,mod(j*51+k*103+t*(1+j%3),y),3,12+j*2);
                }
                box(c,'#ff7732',x0-12,y+8,69,6);
            }
        }
        // Basalt ceiling, stalactites, glowing seams and drifting sparks.
        if(day<.95) for(let x=-16;x<W;x+=16) {
            const n=Math.floor((x+X*.39)/16), h=(54+28*Math.sin(n*.44)+mod(n*37,32))*(1-day);
            box(c,'#24112c',x,0,16,h);
            box(c,'#481630',x,h-8,16,8);
            if(n%7===0) {
                box(c,'#36132b',x,h-8,12,54);
                box(c,'#36132b',x+4,h+46,6,22);
                box(c,'#fa542b',x+4,h+68,6,4);
            }
        }
        for(let i=0;i<62;i++) {
            const x=mod(i*181-X*.45+12*Math.sin(t/36+i),W);
            const y=mod(i*59-Y*.25+(i%10?-1:1)*t*(.35+i%4*.38),H);
            box(c,i%10?i%3?'#ffb843':'#fc5c28':'#431734',x,y,3+i%3,3+i%4);
        }
    }
    function gear(c,x,y,t,r) {
        for(let j=0;j<12;j++) {
            const a=t+j*tau/12;
            box(c,'#321733',x+Math.cos(a)*r-8,y+Math.sin(a)*r-8,16,16);
        }
        for(const [f,col] of [[1,'#321733'],[.86,'#934033'],[.74,'#491c31'],[.31,'#c45932'],[.18,'#36182b']]) {
            c.beginPath(); c.arc(x,y,r*f,0,tau); c.fillStyle=col;c.fill();
        }
        for(let i=0;i<6;i++) box(c,'#8d3a33',x+Math.cos(t+i*tau/6)*r*.53-5,y+Math.sin(t+i*tau/6)*r*.53-5,10,10);
    }
    function back(c,g) {
        const t=g.terrain,v=g.view;
        for(const s of t.floors) {
            for(let x=s.x0+66;x<s.x1;x+=248) {
                if(x<v.x0-80||x>v.x1+80) continue;
                const y=s.f(x);
                if(y>v.y1) continue;
                box(c,'#26132b',x-25,y,50,v.y1-y);
                box(c,'#461a35',x-17,y,9,v.y1-y);
                box(c,'#6a2639',x+14,y,4,v.y1-y);
                for(let j=y+48;j<v.y1;j+=86) if(j>v.y0) {
                    box(c,'#551e32',x-29,j,58,12);box(c,'#88343d',x-28,j,56,3);
                }
                if(x>9800 && x<12500 && y+165>v.y0) gear(c,x,y+88,t.clock*.009,41);
                if((x>13000 && x<16000)||x%3===0) {
                    crystal(c,x-10,y,42,x%2===0); crystal(c,x+9,y,67,x%2!==0);
                }
            }
        }
        for(const s of t.coil.steps) {
            const x=s.x+686,y=s.y-s.rise;
            if(x<v.x0||x>v.x1) continue;
            box(c,'#2b1634',x,y,36,s.rise+12);
            // Pulse a pair of chevrons at exits that require a manual jump.
            if(s.short) for(let j=0;j<2;j++) for(let k=-3;k<=3;k++) {
                const col=(Math.floor(t.clock/18)+j)%2?'#63fff2':'#238493';
                box(c,col,x-31+k*3,y+18+Math.abs(k)*3+j*14,3,5);
            }
            for(let j=y;j<s.y+48;j+=20) {
                box(c,'#a03b34',x,j,30,16);box(c,'#fc923d',x,j,4,16);
            }
        }
        for(const x of [14680,14832]) {
            box(c,'#38203c',x-5,1320,10,350);
            for(let y=1320;y<1670;y+=24) box(c,'#67f2e1',x-4,y,8,12);
        }
    }
    function terrain(c,g) {
        const v=g.view;
        for(const s of g.terrain.floors) {
            const a=Math.max(s.x0,Math.floor(v.x0/4)*4),b=Math.min(s.x1,v.x1);
            if(a>=b) continue;
            const thick=s.oneWay?(s.tier==='high'?42:34):128;
            for(let x=a;x<b;x+=4) {
                const y=round(s.f(x)), w=Math.min(4,b-x);
                if(y>v.y1||y+thick<v.y0) continue;
                const k=mod(Math.floor(x/4),12);
                box(c,'#160f27',x,y,w,thick);
                box(c,k<2?'#67334c':k<7?'#442747':'#2e1b38',x,y+13,w,thick-19-mod(k*7,9));
                box(c,k<6?'#fc8735':'#d6522b',x,y+4,w,6);
                box(c,k===1?'#fff9ba':'#ffcf68',x,y,w,4);
                if(k%6<3) box(c,'#994136',x,y+10,w,4);
                if(thick>50) for(let j=0;j<3;j++) {
                    const u=mod(k+5*j,12);
                    box(c,u<2?'#1b122c':u<5?'#532841':'#30213d',x,y+26+j*30+mod(u,4)*2,w,24);
                    if(u===3||u===4) box(c,j===1?'#eb4924':'#923034',x,y+28+j*30+u*2,w,4);
                }
            }
            for(let x=Math.ceil(a/96)*96;x<b-18;x+=96) {
                const y=s.f(x)+13;
                box(c,'#391932',x,y,16,14);box(c,'#b64a34',x+2,y+2,12,9);
                box(c,'#ffbb52',x+4,y+2,6,5);
            }
        }
    }
    function loops(c,g) {
        for(const l of g.terrain.loops) {
            if(l.cx+l.r<g.view.x0||l.cx-l.r>g.view.x1) continue;
            for(const [offset,w,col] of [[13,28,'#200f2b'],[11,21,'#643046'],[8,13,'#e95727'],[2,5,'#ffdc78']]) {
                c.beginPath();c.arc(l.cx,l.cy,l.r+offset,0,tau);c.strokeStyle=col;c.lineWidth=w;c.stroke();
            }
            for(let i=0;i<36;i++) {
                const a=i*tau/36, x=l.cx+(l.r+16)*Math.cos(a), y=l.cy+(l.r+16)*Math.sin(a);
                box(c,'#39192e',x-6,y-6,12,12);box(c,i%3?'#fc9c44':'#56f8da',x-3,y-3,6,6);
            }
            gear(c,l.cx,l.cy,g.terrain.clock*.018,37);
        }
    }
    function platform(c,p,g) {
        if(p.x<g.view.x0-100||p.x>g.view.x1+100||p.y>g.view.y1+40||p.y<g.view.y0-50)return;
        const x=p.x-p.w/2,y=p.y;
        if(p.ampY) {
            for(let j=y-12;j>g.view.y0;j-=16) {
                box(c,'#261328',p.x-6,j,12,15);box(c,'#a6533c',p.x-3,j,5,12);
            }
        }
        box(c,'#21152b',x,y,p.w,26);box(c,'#ffe494',x,y,p.w,5);
        box(c,'#bf5536',x+4,y+6,p.w-8,6);
        for(let j=8;j<p.w-10;j+=16) box(c,'#51d6cf',x+j,y+15,9,5);
    }
    function lava(c,x,y,w,h,t) {
        if(w<=0||h<0)return;
        box(c,'#c32324',x,y,w,h);
        box(c,'#fc5318',x,y,w,Math.min(25,h));box(c,'#ffdc48',x,y,w,6);
        for(let j=0;j<w;j+=24) {
            const k=mod(Math.floor(t/4)+j*13,19);
            box(c,'#ff9221',x+j,y+6,Math.min(20,w-j),k);
            if(k<7)box(c,'#fffda0',x+j,y-2,Math.min(16,w-j),6);
            if(k===4)box(c,'#ffbc21',x+j,y-12,5,5);
            for(let n=32;n<h;n+=28)box(c,n%3?'#e23519':'#fa5c16',x+j,y+n+k,Math.min(18,w-j),4);
        }
    }
    function front(c,g) {
        const z=g.terrain.coil,v=g.view,t=g.terrain.clock;
        for(const s of z.floods) {
            const x=Math.max(v.x0,s.x-200),w=Math.min(v.x1,s.end+180)-x;
            lava(c,x,s.surface,w,v.y1-s.surface,t);
        }
        for(const p of z.pools) if(p.x+100>v.x0&&p.x<v.x1) lava(c,p.x,p.y,p.w,98,t);
        for(const p of z.vents) {
            box(c,'#5f1630',p.x-20,p.y,40,12);
            box(c,p.warning?'#ffeb6b':'#c43724',p.x-17,p.y,34,6);
            if(p.warning) for(let j=0;j<5;j++)box(c,'#ffbd3f',p.x-14+j*6,p.y-mod(t+j*14,48),4,5);
            if(p.height)lava(c,p.x-16,p.y-p.height,32,p.height,t);
        }
    }
    function hud(c,g) {
        const s=g.terrain.coil.active;
        if(!s||g.titleCard?.timer>0||g.actClear||g.player.gameOver)return;
        const wait=Math.ceil(s.wait-s.age/60),x=g.W/2-82;
        const clearance=s.surface-g.player.y-g.player.radii.height;
        box(c,'#27112c',x,14,164,36);
        box(c,'#7b2831',x+6,42,152,4);
        box(c,'#ff7931',x+6,42,152*Math.max(0,Math.min(1,1-clearance/300)),4);
        c.save();c.fillStyle=clearance<70?'#ff8262':'#ffe786';c.textAlign='center';c.font='bold 18px monospace';
        c.fillText(wait>0?'ERUPTION IN '+wait:'LAVA RISING',g.W/2,35);c.restore();
    }
    root.MagmaCoilArt={background,back,terrain,loops,platform,front,hud};
})(typeof window!=='undefined'?window:globalThis);
