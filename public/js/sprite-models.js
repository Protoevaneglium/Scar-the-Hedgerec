/** Shared sprite-derived relief models; pre-rendered once at build time, one draw per frame. */
(function (root) {
    'use strict';
    let sheet = null, loaded = false, celSheet = null, celLoaded = false;
    const pages = { volume: [], cel: [] };
    function texture(style, index, meta) {
        let entry = pages[style][index];
        if (!entry) {
            entry = pages[style][index] = { image: new root.Image(), loaded: false };
            entry.image.onload = () => { entry.loaded = true; loaded = true; };
            entry.image.onerror = () => { entry.loaded = false; };
            entry.image.src = meta.file;
        }
        return entry.loaded && entry.image.naturalWidth ? entry.image : null;
    }
    function draw(ctx, source, sx, sy, w, h, dx, dy, dw, dh, style) {
        const data = root.ScarSpriteModelData;
        const file = String(source?.src || '').split('assets/').pop();
        const frame = data?.frames[file + ':' + [sx, sy, w, h].join(',')];
        if (!frame || typeof root.Image !== 'function') return false;
        const styleKey = style === 'cel' ? 'cel' : 'volume';
        if (frame.texture && data.textures?.[styleKey]) {
            const packed = frame.texture, image = texture(styleKey, packed.page, data.textures[styleKey][packed.page]);
            if (!image) return false;
            const p = data.padding;
            ctx.drawImage(image, packed.x, packed.y, frame.w, frame.h,
                dx-p*dw/w, dy-p*dh/h, dw*(w+2*p)/w, dh*(h+2*p)/h);
            return true;
        }
        if(style==='cel'){
            if(!celSheet){celSheet=new root.Image();celSheet.onload=()=>{celLoaded=true;};celSheet.onerror=()=>{celLoaded=false;};celSheet.src='assets/models/sprite_cel.png';}
            if(!celLoaded||!celSheet.naturalWidth)return false;
        }else if (!sheet) {
            sheet = new root.Image();
            sheet.onload = () => { loaded = true; };
            sheet.onerror = () => { loaded = false; };
            sheet.src = 'assets/models/sprite_models.png';
        }
        if (style!=='cel'&&(!loaded || !sheet.naturalWidth)) return false;
        const p = data.padding;
        ctx.drawImage(style==='cel'?celSheet:sheet, frame.x, frame.y, frame.w, frame.h,
            dx-p*dw/w, dy-p*dh/h, dw*(w+2*p)/w, dh*(h+2*p)/h);
        return true;
    }
    root.ScarSpriteModels = { draw, get loaded() { return loaded; } };
})(typeof window !== 'undefined' ? window : globalThis);
