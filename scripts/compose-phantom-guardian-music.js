/** Original 150 BPM desert-temple boss loop, deterministic stereo PCM. */
'use strict';
const fs=require('fs'),path=require('path');
const rate=24000,beat=60/150,bars=16,n=Math.round(rate*beat*bars*4),a=new Float32Array(n),b=new Float32Array(n);
let seed=0x3ac3;const noise=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/2147483648-1;};
function sound(at,len,pan,fn){
    const start=Math.round(at*beat*rate),count=Math.round(len*rate);
    for(let i=0;i<count;i++){const v=fn(i/rate),k=(start+i)%n;a[k]+=v*(1-pan)*.5;b[k]+=v*(1+pan)*.5;}
}
function note(at,midi,len,amp,pan=0,metal=false){
    const hz=440*2**((midi-69)/12),duration=len*beat;
    sound(at,duration+.08,pan,t=>{
        const env=Math.min(1,t*400)*Math.max(0,1-t/(duration+.08));
        return amp*env*(Math.sin(2*Math.PI*hz*t+(metal?2.8:.7)*Math.exp(-t*15)*Math.sin(2*Math.PI*hz*t*2))+.18*Math.sin(4*Math.PI*hz*t));
    });
}
const bass=[38,38,41,38,43,41,37,37],melody=[74,77,76,74,73,69,70,73];
for(let bar=0;bar<bars;bar++){
    const root=bass[bar%8];
    for(let step=0;step<8;step++){
        const at=bar*4+step*.5;note(at,root+(step===5?12:0),.36,.32,0);
        sound(at,.14,0,t=>.55*Math.sin(2*Math.PI*(42*t+3*(1-Math.exp(-t*30))))*Math.exp(-t*25));
        sound(at+.25,.055,.5,t=>noise()*.13*Math.exp(-t*65));
        if(step%2) sound(at,.15,-.25,t=>(noise()*.3+Math.sin(2*Math.PI*180*t)*.15)*Math.exp(-t*28));
        if(bar%4>0)note(at,melody[(step+bar)%8],step===7?.75:.3,.22,step%2?.3:-.3,true);
    }
    for(const [i,interval] of [0,7,12].entries())note(bar*4,root+24+interval,3.7,.07,i*.45-.45,true);
    if(bar%4===3)for(let i=0;i<4;i++)note(bar*4+3+i*.25,81+i*2,.2,.12,0,true);
}
const pcm=Buffer.alloc(n*4);for(let i=0;i<n;i++){pcm.writeInt16LE(Math.round(Math.tanh(a[i]*1.3)*27000),i*4);pcm.writeInt16LE(Math.round(Math.tanh(b[i]*1.3)*27000),i*4+2);}
const header=Buffer.alloc(44);header.write('RIFF');header.writeUInt32LE(36+pcm.length,4);header.write('WAVEfmt ',8);header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(2,22);header.writeUInt32LE(rate,24);header.writeUInt32LE(rate*4,28);header.writeUInt16LE(4,32);header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(pcm.length,40);
fs.writeFileSync(path.resolve(__dirname,'../public/assets/phantom_guardian.wav'),Buffer.concat([header,pcm]));
console.log('Composed Phantom Guardian: '+(n/rate).toFixed(1)+' seconds');
