'use strict';
module.exports=function controls(p) {
    const t=p.terrain, z=t.coil, feet=p.y+p.radii.height;
    const s=z.steps.find(s=>p.x>=s.x-56 && (p.x<s.x+624 || (p.x<s.x+696 && feet>s.y-s.rise+42)));
    if(s) {
        const dx=p.x-s.x, dy=s.y-feet;
        let target, jump=false;
        if(dy < -26) target=662;
        else if(dy<40) { target=300; jump=dx>42; }
        else if(dy<100) { target=515; jump=dx>258; }
        else if(dy<150) {
            target=s.piston?626:550;
            jump=s.piston && dx>=490 && dx<550;
        } else {
            target=754;
            jump=dy>s.rise-82;
            if (!jump && s.piston) target=628;
        }
        if (!p.grounded && p.ysp<0) target=p.springTwirl?760:dy>135?638:dy>60?515:300;
        if (p.groundSurface?.ownerPlatform && s.piston && dx>560) {
            jump=dy>s.rise-76;
            target=jump?764:630;
        }
        if(dx>600 && dy<0)target=754;
        if(dx>604 && !s.piston) target=760;
        const d=target-dx, v=p.grounded?p.gsp:p.xsp;
        const brake=Math.sign(v)*v*v/0.98;
        return {right:d>brake+2,left:d<brake-2,jumpPressed:p.grounded&&jump,jumpHeld:true};
    }
    const danger=t.enemies.some(e=>e.alive && Math.abs(e.y-p.y)<94 && e.x>p.x-18 && e.x-p.x<140)
        || [...z.pools,...z.vents].some(v=>v.x>p.x-20&&v.x-p.x<134);
    return {right:true,jumpPressed:p.grounded&&danger,jumpHeld:true};
};
