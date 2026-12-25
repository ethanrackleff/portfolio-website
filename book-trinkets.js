function shelfTrinket(name) {
    const sizes = { fox: [72,76], bear: [86,53], rocks: [60,47], vase: [64,90], clock: [78,66], lantern: [54,78] };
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
            const r = Math.round(rx * Math.sqrt(1 - (i / ry) ** 2));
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
    function shape(c, ...p) {
        const ys = p.filter((_,i) => i%2);
        for (let y=Math.min(...ys); y<=Math.max(...ys); y++) {
            const cuts=[];
            for (let i=0,j=p.length-2; i<p.length; j=i,i+=2) {
                if ((p[i+1]>y) !== (p[j+1]>y))
                    cuts.push(Math.round(p[i]+(y-p[i+1])*(p[j]-p[i])/(p[j+1]-p[i+1])));
            }
            cuts.sort((a,b)=>a-b);
            for (let i=0; i<cuts.length; i+=2) box(c,cuts[i],y,cuts[i+1]-cuts[i]+1,1);
        }
        line(c,...p,p[0],p[1]);
    }
    function fox(on) {
        shape(ink,14,30,39,30,50,50,52,69,47,75,6,75,2,69,5,53);
        shape(light,13,36,19,39,14,61,11,72,5,69,8,52);
        shape(half,30,37,38,34,47,52,47,64,26,68);
        shape(paper,15,33,36,33,34,44,31,49,31,46,26,58,23,52,23,56,17,46,18,50,14,42);
        for (const x of [16,26]) {
            line(paper,x,52,x+2,67,x,71);
            box(light,x-2,69,7,4);
            line(ink,x+1,70,x,73);
        }
        shape(ink,0,27,6,18,5,0,19,10,30,10,44,0,43,18,49,27,39,34,24,42,7,33);
        for (const d of [-1,1]) {
            const f = (c,...pts) => shape(c,...pts.map((v,i)=>i%2?v:24+d*v));
            f(half,4,12,17,4,16,21);
            f(paper,8,14,16,6,14,17);
            f(ink,9,15,15,10,13,19);
            f(light,0,12,7,13,15,19,21,26,10,31,2,34,0,33);
            f(paper,0,35,6,28,13,25,19,25,17,28,21,27,15,31,6,35,0,39);
            const x=24+8*d;
            if (on) {
                line(ink,x-3,23,x,25,x+3,23);
                line(ink,x-3,24,x,26,x+3,24);
            } else { oval(paper,x,24,3); oval(ink,x,24,2,2); dot(paper,x-1,23); }
            line(ink,24+4*d,14,24+6*d,18);
        }
        oval(ink,24,33,3,2);
        line(ink,24,33,24,36);
        shape(ink,28,74,30,65,41,58,52,53,62,42,66,29,71,43,70,58,65,67,56,73,44,75);
        shape(half,31,72,35,65,54,54,62,47,68,48,66,60,59,68,50,72);
        shape(paper,56,53,64,42,66,35,69,45,68,54,65,49,63,55,62,51,56,57);
        line(paper,38,67,53,61,60,56);
        line(ink,46,70,56,66,62,60);
    }
    function bear(on) {
        shape(ink,25,24,40,30,39,43,43,48,43,51,31,51,26,42);
        shape(ink,57,25,70,36,72,45,66,51,53,51,54,47,59,44);
        oval(ink,81,18,4,4);
        shape(ink,0,26,9,20,12,13,20,9,32,4,43,2,55,5,72,5,80,10,84,20,81,35,83,48,80,52,67,52,66,49,70,44,63,39,56,36,44,38,32,36,27,47,28,52,13,52,12,48,17,45,17,34,7,34,1,31);
        oval(ink,16,9,6);
        oval(half,16,9,4);
        oval(ink,29,8,7);
        shape(half,5,26,11,22,15,15,22,11,35,6,43,4,58,8,73,7,79,13,81,23,78,36,80,47,77,50,69,50,73,44,67,38,61,34,47,35,31,31,24,44,24,50,15,50,20,45,20,31,9,31);
        shape(light,9,24,16,14,28,13,35,8,43,5,60,10,71,8,77,13,64,17,51,15,39,22,35,30,28,25,24,34,19,29,10,30);
        shape(paper,3,28,10,23,15,24,19,28,12,32,5,31);
        panel(ink,0,25,7,5);
        line(ink,5,31,11,31,14,29);
        oval(paper,16,20,4,3);
        oval(ink,16,20,2,2);
        dot(paper,15,19);
        oval(ink,29,10,6);
        oval(paper,29,9,4);
        oval(ink,29,11,3);
        line(ink,24,16,21,23,17,26);
        line(ink,39,9,49,13,57,13,69,10);
        line(paper,52,25,58,22,63,21);
        line(ink,39,11,34,17,30,25);
        line(ink,60,15,53,19,45,20);
        line(ink,69,20,63,24,59,31,62,36);
        line(paper,73,22,68,27,68,32);
        for (const x of [18,21,72,75]) box(ink,x,48,1,3);
        if (on) {
            shape(ink,10,30,14,35,11,41,13,45,5,45,8,41,6,36);
            shape(paper,10,33,12,36,10,40,8,36);
            dot(ink,9,35);
        }
    }
    function sprig(x,y,d) {
        line(ink,x,y,x+2*d,y-8,x+6*d,y-12);
        shape(ink,x+d,y-6,x-4*d,y-8,x-6*d,y-13,x-d,y-11);
        shape(ink,x+3*d,y-8,x+6*d,y-14,x+11*d,y-15,x+9*d,y-11);
    }
    function rocks(on) {
        for (const [x,y,w,h,t] of [[29,40,29,6,half],[33,30,21,6,light],[26,21,16,5,shade],[29,13,11,4,half],[26,6,6,4,light]]) {
            oval(ink,x,y,w,h);
            oval(t,x-1,y-1,w-3,h-2);
            line(paper,x-w+5,y-1,x-Math.floor(w/2),y-h+2,x+1,y-h+2);
        }
        if (on) sprig(13,37,-1);
    }
    function vase(on) {
        const blooms=[[8,23,20,25],[24,8,23,22],[49,13,35,26],[56,34,46,35],[35,27,34,34]];
        for (const [x,y,u,v] of blooms) {
            line(ink,32,57,u,v,x,y);
            const m=Math.round((u+32)/2), n=Math.round((v+57)/2);
            sprig(m,n+4,x>32?1:-1);
            const r = on?4:2;
            for (let i=0;i<6;i++) {
                const a=Math.PI*i/3;
                const xx=x+Math.round(r*Math.cos(a)), yy=y+Math.round(r*Math.sin(a));
                oval(ink,xx,yy,r-1);
                if (on) oval(paper,xx,yy,r-2);
            }
            oval(ink,x,y,2);
            dot(paper,x,y);
        }
        for (let y=0;y<39;y++) {
            const r = Math.round(7+12*Math.exp(-((y-25)**2)/96));
            box(ink,32-r,51+y,2*r+1,1);
            if (y>0 && y<37) {
                box(paper,34-r,51+y,2*r-3,1);
                box(half,32+Math.floor(r*.53),51+y,Math.ceil(r*.47)-1,1);
                if (y>14) box(light,35-r,51+y,2,1);
            }
        }
        panel(ink,22,49,21,5);
        box(paper,25,51,14,1);
        for (const y of [59,62]) box(ink,24,y,17,1);
        for (let j=0;j<3;j++) {
            const y=72+j*3;
            line(ink,15,y,20,y+2,26,y-1,32,y+2,38,y-1,44,y+2,49,y);
        }
    }
    function clock(on) {
        box(ink,6,62,12,4);
        box(ink,60,62,12,4);
        oval(ink,39,26,26);
        oval(half,39,26,23);
        for (let y=23;y<58;y++) {
            const x= Math.max(3,Math.round(13-10*((y-23)/34)**2));
            box(ink,x,y,78-2*x,1);
            box(half,x+2,y,74-2*x,1);
        }
        for (const [x,w] of [[3,72],[0,78]]) {
            const y=x===3 ? 54 : 58;
            panel(ink,x,y,w,6);
            box(paper,x+2,y+1,w-4,1);
        }
        oval(ink,39,27,22);
        oval(paper,39,27,20);
        oval(ink,39,27,19);
        oval(paper,39,27,18);
        for (let i=0;i<12;i++) {
            const x=Math.cos(i*Math.PI/6), y=Math.sin(i*Math.PI/6);
            line(ink,39+17*x,27+17*y,39+14*x,27+14*y);
            if (i%3===0) oval(ink,39+Math.round(16*x),27+Math.round(16*y),1);
        }
        const a=on?[39,14,39,27,48,27]:[29,20,39,27,50,19];
        line(ink,...a);line(ink,...a.map((v,i)=>i%2?v+1:v));
        oval(ink,39,27,3);
        dot(paper,39,27);
        for (const x of [14,64]) {
            oval(ink,x,47,4);
            oval(paper,x,47,2);
            dot(ink,x,47);
            if (on) for (const k of [-1,0,1]) line(ink,x,9,x+(x===14?-6:6),9+k*5);
        }
    }
    function lantern(on) {
        oval(ink,27,26,26);
        oval(0,27,26,24);
        panel(ink,21,8,13,5);
        panel(ink,17,12,21,10);
        box(half,19,14,17,5);
        for (let x=21;x<=33;x+=4) box(ink,x,13,2,6);
        for (const s of [-1,1]) {
            for (let x=0;x<5;x++) {
                line(ink,27+(7+x)*s,16,27+(19+x)*s,24,27+(19+x)*s,53,27+(11+x)*s,68);
            }
            line(paper,27+9*s,17,27+21*s,25,27+21*s,52,27+13*s,66);
        }
        oval(ink,27,45,17,19);
        oval(on?paper:half,27,45,15,17);
        oval(ink,27,25,18,5);
        box(half,14,24,27,2);
        line(paper,14,41,16,36,18,34);
        panel(ink,19,55,17,9);
        box(ink,25,49,5,7);
        if (on) {
            shape(ink,26,51,21,47,21,43,26,35,26,31,33,42,33,47,30,51);
            shape(paper,26,49,24,46,28,40,30,46,29,49);
        }
        line(ink,13,30,41,58); line(ink,41,30,13,58);
        panel(ink,11,60,33,6,2);
        panel(ink,7,64,41,12,4);
        panel(half,10,66,35,8,2);
        panel(ink,5,73,45,5);
        box(paper,8,74,38,1);
        oval(ink,27,68,5);oval(paper,27,68,3);box(ink,26,66,3,5);
    }
    function render(pressed) {
        pixels.fill(0);
        ({fox, bear, rocks, vase, clock, lantern})[name](pressed);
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
