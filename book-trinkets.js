function shelfTrinket(name) {
    const sizes = { fern: [84,84], mac: [70,68], mug: [56,56], mountain: [84,62], camera: [70,52] };
    const [width, height] = sizes[name];
    const ink = 1, paper = 2, half = 3, shade = 4, light = 5;
    const pixels = new Uint8Array(width * height);
    function dot(c, x, y) {
        if (x < 0 || y < 0 || x >= width || y >= height) return;
        const stipple = !(y % 2) && !((x + y) % 4);
        if (c === half) c = (x + y) % 2 ? ink : paper;
        if (c === shade) c = stipple ? paper : ink;
        if (c === light) c = stipple ? ink : paper;
        pixels[y * width + x] = c;
    }
    function box(c, x, y, w, h) {
        for (let j = y; j < y+h; j++) for (let i = x; i < x+w; i++) dot(c, i, j);
    }
    function oval(c, x, y, rx, ry = rx) {
        for (let i = -ry; i <= ry; i++) {
            const r = ry ? Math.round(rx * Math.sqrt(1 - (i / ry) ** 2)) : rx;
            box(c, x-r, y+i, r*2+1, 1);
        }
    }
    function line(c, ...p) {
        for (let i = 0; i+3 < p.length; i += 2) {
            const dx = p[i+2]-p[i], dy = p[i+3]-p[i+1], n = Math.max(1, Math.abs(dx), Math.abs(dy));
            for (let j = 0; j <= n; j++) dot(c, Math.round(p[i]+j*dx/n), Math.round(p[i+1]+j*dy/n));
        }
    }
    function panel(c, x, y, w, h, cut = 1) {
        for (let j = 0; j < h; j++) {
            const k = Math.max(0, cut-j, cut+j-h+1);
            box(c, x+k, y+j, w-k*2, 1);
        }
    }
    function fern(lit) {
        function frond(x, y, a, b, n, m, length) {
            const pos = t => [Math.round((1-t)**2*x + 2*t*(1-t)*a + t*t*n), Math.round((1-t)**2*y + 2*t*(1-t)*b + t*t*m)];
            for (let i = 0; i < 32; i++) {
                const [u,v] = pos(i/32), [p,q] = pos((i+1)/32);
                line(ink,u,v,p,q);
                line(ink,u-1,v,p-1,q);
            }
            for (let i = 0; i < 8; i++) {
                const t = .14 + i*.112;
                const [u,v] = pos(t);
                const angle = Math.atan2((b-y)*(1-t)+(m-b)*t,(a-x)*(1-t)+(n-a)*t);
                const l = length * (.2 + .8 * Math.sin(Math.PI*t));
                for (const side of [-1,1]) {
                    const tilt = angle + side * (1.25 - .43*t);
                    const dx = Math.cos(tilt), dy = Math.sin(tilt);
                    for (let j=0; j<l; j+=.6) {
                        const distance = j/l;
                        const droop = distance ** 2 * 1.8;
                        const thickness = Math.round(Math.sin(distance * Math.PI) * l * .15);
                        const lx = Math.round(u+j*dx), ly = Math.round(v+j*dy+droop);
                        oval(ink,lx,ly,thickness);
                    }
                    if (l > 8) line(paper,u+dx*2,v+dy*2,u+dx*4,v+dy*4);
                }
            }
        }
        for (const f of [[42,55,21,9,3,48,11],[44,53,17,5,9,26,10],[44,53,49,11,32,0,10],
            [43,54,39,6,66,10,10],[42,55,69,8,82,32,10],[43,54,60,26,77,55,9]]) frond(...f);
        for (let j=0; j<26; j++) {
            const k = Math.floor(j/4);
            box(ink,23+k,57+j,40-2*k,1);
            box(paper,25+k,57+j,35-2*k,1);
            box(half,55-k,57+j,5,1);
        }
        box(ink,30,82,26,2);
        panel(ink,20,52,46,8,2);
        box(paper,22,54,41,3);
        box(half,55,54,8,3);
        box(ink,24,59,37,2);
        for (const y of [66,76]) box(ink,27,y,31,1);
        for (const x of [30,38,46,54]) {
            line(ink,x-3,71,x,68,x+3,71,x,74,x-3,71);
            dot(ink,x,71);
        }
        frond(43,54,26,28,18,64,6);
        frond(42,54,53,33,64,62,6);
        if (lit) for (const [x,y] of [[18,20],[53,13],[75,36],[11,41],[33,28]]) {
            for (const [u,v] of [[0,-3],[3,0],[0,3],[-3,0]]) {
                oval(ink,x+u,y+v,3);
                oval(paper,x+u,y+v,2);
            }
            oval(ink,x,y,2);
            dot(paper,x,y);
        }
    }
    function mac(lit) {
        panel(ink,8,0,53,56,3);
        panel(half,10,2,49,51,2);
        panel(paper,10,2,46,50,2);
        box(ink,55,4,1,47);
        panel(ink,14,6,37,29,3);
        panel(half,16,8,33,25,2);
        panel(ink,17,9,31,23,3);
        box(paper,24,15,3,6);
        if (lit) line(paper,36,19,38,17,40,17,42,19);
        else box(paper,38,15,3,6);
        line(paper,26,24,28,26,36,26,38,24);
        line(paper,26,25,28,27,36,27,38,25);
        box(ink,33,40,18,2);
        box(ink,47,44,3,1);
        panel(ink,15,41,7,6);
        box(paper,17,43,3,2);
        box(half,13,50,39,1);
        box(ink,12,54,45,4);
        box(shade,14,54,40,2);
        for (let j = 0; j < 12; j++) {
            const k = Math.max(0,4-Math.floor(j/2));
            box(ink,k,56+j,56-2*k,1);
            if (j > 0 && j < 9) box(paper,k+2,56+j,52-2*k,1);
        }
        for (let y = 58; y <= 62; y+=2) {
            for (let x = 7; x < 49; x+=4) box(ink,x+(y===60?1:0),y,3,1);
        }
        box(ink,19,63,18,1);
        box(half,2,66,51,1);
        line(ink,59,49,64,50,65,60);
        panel(ink,59,56,11,12,3);
        panel(paper,61,57,7,9,2);
        box(ink,61,60,7,1);
    }
    function mug(lit) {
        for (const [x,y] of [[12,6],[21,0],[30,4]]) {
            for (let i=y; i<20; i++) {
                const dx = Math.round(1.9*Math.sin(i*.44+x+lit*2.6));
                box(ink,x+dx,i, i<y+3 ? 1 : 2, 1);
            }
        }
        oval(ink,44,36,11,10);
        oval(paper,44,36,9,8);
        oval(ink,44,36,6,6);
        oval(0,44,36,4,4);
        for (let i=0; i<31; i++) {
            const x = Math.round(.13*i + Math.max(0,i-23)**2*.12);
            box(ink,x,23+i,43-2*x,1);
            if (i < 29) {
                box(paper,x+2,23+i,38-2*x,1);
                box(half,32-x,23+i,8,1);
            }
        }
        panel(ink,10,52,23,4,1);
        box(paper,12,53,18,1);
        oval(ink,21,24,21,4);
        oval(paper,21,24,19,3);
        oval(ink,21,25,17,2);
        for (const y of [33,44]) box(ink,4,y,34,1);
        for (const x of [8,17,26,35]) {
            line(ink,x-4,38,x,35,x+4,38,x,42,x-4,38);
            box(ink,x-1,38,3,2);
        }
        line(ink,31,25,36,28,37,36);
        panel(ink,33,35,9,10,1);
        panel(paper,34,36,7,8,1);
        line(ink,36,41,38,38,39,41);
    }
    function mountain(lit) {
        box(ink,0,0,84,62);
        box(half,2,2,80,58);
        box(ink,4,4,76,54);
        box(paper,5,5,74,52);
        box(ink,8,8,68,46);
        box(lit?ink:paper,9,9,66,44);
        if (lit) {
            for (let i=0; i<18; i++) dot(paper,11+(i*23)%61,10+(i*13)%19);
            oval(paper,59,18,6);
            oval(ink,62,16,5);
        } else {
            oval(ink,59,18,6);
            for (const [x,y] of [[14,17],[46,21],[65,24]]) {
                box(half,x,y,9,1);
                box(half,x+3,y-1,4,1);
            }
        }
        for (let x=9;x<=74;x++) {
            const a = Math.abs(x-32), b = Math.abs(x-47);
            const y = Math.round(Math.min(14+a*1.15,23+b*.82,25+Math.abs(x-71)*.7,36)+Math.sin(3*x)*.95);
            box(x>32 && x<42 ? half : light,x,y,1,42-y);
            box(ink,x,y,1,2);
            if (a<8) box(paper,x,y+1,1,Math.round((8-a)*(.5+.37*Math.sin(x*2))));
            const ridge = Math.round(37+Math.sin(x*.16)*1.8+Math.sin(x*.83)*1.4);
            box(shade,x,ridge,1,42-ridge);
            box(lit?shade:light,x,42,1,11);
        }
        box(ink,9,41,66,1);
        for (const y of [43,45,48,50]) box(lit?paper:ink,53+y%7,y,9-y%5,1);
        for (const [x,y,h] of [[14,25,27],[21,33,19],[27,41,12],[70,30,24],[63,40,14]]) {
            for (let i=0;i<h;i++) {
                const w = Math.min(5,Math.floor(i*.12+(i%6)*.59));
                box(ink,x-w,y+i,1+w*2,1);
            }
        }
    }
    function camera(lit) {
        panel(ink,0,12,70,39,3);
        panel(paper,2,14,66,34);
        panel(ink,4,8,14,6);
        box(half,6,9,10,2);
        panel(ink,51,9,12,4);
        box(half,53,10,8,2);
        for (let y=0;y<14;y++) {
            const k=Math.min(6,Math.floor(y*.63));
            box(ink,26-k,y,17+2*k,1);
            if (y>=2) box(paper,28-k,y,13+2*k,1);
        }
        box(ink,29,6,11,5);
        box(half,31,7,7,2);
        box(ink,1,21,68,25);
        box(shade,4,23,62,21);
        box(ink,4,17,8,2);
        box(ink,52,16,12,4);
        box(paper,54,17,8,2);
        panel(ink,3,22,10,24);
        box(half,5,24,2,18);
        for (const [r,tone] of [[21,ink],[19,paper],[18,half],[16,ink],[13,paper],[12,ink],[10,shade],[8,ink]]) oval(tone,35,30,r);
        oval(paper,31,25,3);
        oval(paper,39,35,1);
        if (lit) {
            for (let i=0;i<8;i++) {
                const x=Math.cos(Math.PI*i/4), y=Math.sin(Math.PI*i/4);
                line(ink,60+Math.round(5*x),8+Math.round(5*y),60+Math.round(8*x),8+Math.round(8*y));
            }
            oval(ink,60,8,4);
            oval(paper,60,8,3);
            box(paper,58,14,4,4);
            oval(paper,35,30,8);
            oval(half,35,30,5);
        }
    }
    function render(pressed) {
        pixels.fill(0);
        ({fern, mac, mug, mountain, camera})[name](pressed);
        const paths = ["","",""];
        for (let y=0; y<height; y++) {
            for (let x=0; x<width;) {
                const start=x, c=pixels[y*width+x++];
                while (x<width && pixels[y*width+x]===c) x++;
                if (c) paths[c] += "M"+start+" "+y+"h"+(x-start)+"v1H"+start+"Z";
            }
        }
        return '<path fill="var(--ink)" d="'+paths[ink]+'"/><path fill="var(--paper)" d="'+paths[paper]+'"/>';
    }
    return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges" aria-hidden="true">
        <g class="trinket-off">${render(false)}</g><g class="trinket-on">${render(true)}</g>
    </svg>`;
}
