function createBikeModel(canvas, sections) {
    const ctx = canvas.getContext("2d");
    const tau = Math.PI * 2;
    const { sin, cos, hypot, min, max, round, floor, ceil } = Math;
    // The reference photo defines x and y. Positive z faces the drivetrain side.
    const points = [], faces = [], lines = [];
    const dither = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    let part, pivot = 0;

    const sub = (a, b) => a.map((v, i) => v - b[i]);
    const move = (p, v, k) => p.map((s, i) => s + v[i] * k);
    const unit = v => v.map(x => x / hypot(...v));
    const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
    function point([x, y, z]) {
        points.push({ x, y, z, pivot });
        return points.length - 1;
    }
    function line(a, b, tone = .9, width = 1) {
        lines.push([point(a), point(b), tone, width, part]);
    }
    function quad(a, b, c, d, tone) {
        faces.push([a, b, c, tone, part], [a, c, d, tone, part]);
    }
    function profile(rows, count, vertex) {
        let previous;
        for (const row of rows) {
            const ring = Array.from({ length: count }, (_, j) => point(vertex(row, j * tau / count)));
            if (previous) {
                for (let j = 0; j < count; j++) {
                    const k = (j + 1) % count;
                    quad(previous[j], previous[k], ring[k], ring[j], row[2]);
                }
            }
            previous = ring;
        }
    }
    function tube(a, b, r, end = r, tone = .94, oval = 1, count = 10) {
        const axis = unit(sub(b, a));
        const u = unit(cross(axis, Math.abs(axis[2]) < .96 ? [0, 0, 1] : [0, 1, 0]));
        const v = cross(axis, u);
        profile([[a, 0], [a, r, tone], [b, end, tone], [b, 0, tone]], count,
            ([p, radius], t) => move(move(p, u, radius * cos(t)), v, radius * oval * sin(t)));
    }
    function path(coords, radius, tone) {
        coords.slice(1).forEach((b, i) => tube(coords[i], b, radius, radius, tone, 1, 7));
    }
    function wheel(x, y, rows, n = 80) {
        profile(rows, n, ([radius, z], t) => [x + radius * cos(t), y + radius * sin(t), z]);
    }
    function circlePoint(x, y, r, z, t) {
        return [x + r * cos(t), y + r * sin(t), z];
    }
    function decal(word, a, b, height, tone, italic = false) {
        const buffer = document.createElement("canvas");
        buffer.width = 256;
        buffer.height = 40;
        const brush = buffer.getContext("2d");
        brush.font = (italic ? "italic " : "") + "bold 32px Arial";
        const w = min(256, ceil(brush.measureText(word).width));
        brush.fillText(word, 0, 31);
        const bitmap = brush.getImageData(0, 0, w, 40).data;
        const axis = sub(b, a);
        const vertical = unit(a[2] < 0 ? [axis[1], -axis[0], 0] : [-axis[1], axis[0], 0]);
        const at = (x, y) => move(move(a, axis, x / w), vertical, (y - 20) * height / 24);
        for (let y = 1; y < 39; y++) {
            for (let x = 0; x < w;) {
                if (bitmap[(y * w + x) * 4 + 3] < 112) { x++; continue; }
                let start = x++;
                while (x < w && bitmap[(y * w + x) * 4 + 3] >= 112) x++;
                quad(point(at(start, y)), point(at(x, y)), point(at(x, y + 1)), point(at(start, y + 1)), tone);
            }
        }
    }

    part = sections.wheels;
    for (const x of [196, 732]) {
        pivot = x;
        wheel(x, 576, [[145,-3],[149,-10,.92],[162,-12,.86],[169,-11,1],[172,-8,.74],
            [180,-6,.94],[184,0,.87],[181,6,.92],[173,8,.98],[170,9,.74],[168,11,.98],
            [164,12,.95],[149,10,.88],[145,4,.96],[145,-3,.96]]);
        for (let i = 0; i < 24; i++) {
            const side = i % 2 ? -1 : 1;
            const t = i * tau / 24;
            line(circlePoint(x,576,11,side*20,t+(i%4<2?.8:-.8)), circlePoint(x,576,146,0,t), .59);
        }
        for (const a of [0, Math.PI]) {
            for (let i = -5; i <= 5; i++) {
                const angle = a + i * .025;
                line(circlePoint(x,576,154,12,angle), circlePoint(x,576,i%2 ? 157 : 161,12,angle), .44);
            }
        }
        line([x,722,0],[x,710,0],1,3);
        tube([x,576,-31],[x,576,29],10,10,.93);
        wheel(x,576,[[32,-24],[37,-24,.4],[38,-22,.62],[32,-22,.35],[32,-24,.83]],40);
        for (let i = 0; i < 6; i++) {
            const t = i * tau / 6;
            tube(circlePoint(x,576,8,-23,t),circlePoint(x,576,34,-23,t+.5),2,3,.63,1,5);
        }
    }
    pivot = 0;
    part = sections.frame;
    tube([335,376,0],[618,337,0],4.6,8,.94,1.8);
    tube([336,374,0],[407,614,0],13,9,.93,.97);
    tube([407,614,0],[624,366,0],16,14,.9,1.04);
    tube([615,329,0],[637,393,0],17,20,1,.84);
    tube([631,376,0],[642,402,0],19,14,.87);
    tube([305,264,0],[337,376,0],10,9,.92,.68);
    tube([333,374,0],[336,384,0],13,13,1);
    tube([406,614,-27],[406,614,26],19,19,.98);
    for (const s of [-1, 1]) {
        const z = 34*s;
        tube([196,576,z],[357,445,s*7],5,4,.94,.98);
        tube([195,576,z],[407,614,s*10],5,12,.93,.63);
        tube([642,392,s*9],[732,576,29*s],13,5.6,.94,.72);
        for (const x of [196,732]) {
            tube([x,576,28*s],[x,576,37*s],7,5,.93);
            tube([x,576,37*s],[x,576,38*s],3,3,.54);
        }
        const a = [455,560,16*s], b = [579,418,16*s];
        decal("cannondale",s>0?a:b,s>0?b:a,20,.025);
        path([[276,250,s*18],[290,263,s*12],[322,259,s*12],[346,244,s*10]],2,.97);
    }
    tube([297,264,-16],[297,264,16],5,5,.9);
    profile([[238,0],[253,23,.92],[283,39,.92],[310,33,.93],[340,16,.92],[374,12,.96],[380,0,.9]],16,
        ([x,r],t) => [x,241+Math.max(0,1-Math.abs(x-283)/41)*6+sin(t)*min(7,r*.26),cos(t)*r]);
    tube([614,330,0],[606,311,0],15,14,.96);
    tube([606,313,0],[658,305,0],12,9,.94,1.2);
    tube([658,305,-89],[658,305,89],10,10,.96,1.35);
    for (const s of [-1,1]) {
        const z = 101*s;
        path([[658,305,88*s],[680,306,z],[697,310,z],[706,320,z],[705,337,z],
            [696,352,z],[681,363,z],[654,371,z],[626,374,106*s]],7.2,.96);
        tube([685,307,z],[726,305,z],10,12,.93);
        tube([725,305,z],[737,281,z],12,7,.98);
        path([[733,302,z],[725,341,z],[721,351,z],[725,364,z]],3.6,.91);
        line([723,311,z],[717,337,z],.83,3);
        for (let i = 0; i < 5; i++) line([636+6*i,367,z],[636+6*i,378,z],.65);
    }

    part = sections.drive;
    for (let i = 0; i < 9; i++) {
        const r = 34 - i*3;
        wheel(196,576,[[1,14+i*2],[r,14+i*2,.58],[r,15+i*2,.8],[1,15+i*2,.47]],28);
    }
    path([[196,576,38],[173,594,39],[194,601,39],[214,614,39],[218,645,32],[211,683,31]],5,.94);
    for (const [x,y] of [[178,602],[217,681]]) tube([x,y,25],[x,y,35],9,9,.93);
    tube([378,532,22],[392,562,26],8,6,.93);
    pivot = 407;
    wheel(407,614,[[41,24],[51,24,.89],[52,29,.97],[47,30,.72],[41,30,.96],[41,24,.96]],56);
    for (let i=0; i<4; i++) {
        const t = i*tau/4+.46;
        tube(circlePoint(407,614,8,31,t),circlePoint(407,614,44,29,t+.09),9,5,.96);
    }
    for (const s of [-1,1]) {
        tube([407,614,37*s],[407+s*91,614,39*s],11,7,.94,.58);
    }
    tube([407,614,42],[407,614,44],9,8,.63);
    decal("105",[436,614,45],[468,614,45],8,.31,true);
    pivot = 0;
    const chain = [[192,558,27],[406,562,28],[445,579,28],[458,615,28],[437,656,28],
        [408,666,28],[213,688,29],[209,681,29],[220,640,27],[185,603,27],[180,572,27],[192,558,27]];
    for (let i=1; i<chain.length; i++) {
        const a=chain[i-1], b=chain[i], axis=sub(b,a);
        line(a,b,.68,3);
        for(let j=0; j<hypot(...axis); j+=6) line(move(a,unit(axis),j),move(a,unit(axis),j+2),.95,4);
    }
    part = sections.bottles;
    for (const [x,y,dx,dy] of [[421,541,-.28,-.96],[464,508,.66,-.75]]) {
        const at = (along,offset=0,z=0) => [x+along*dx-dy*offset, y+along*dy+dx*offset,z];
        profile([[0,0],[0,17,.92],[3,20,.89],[62,20,.91],[68,16,.88],[74,16,.96],
            [78,19,.8],[90,19,.93],[95,17,.91],[96,17,.42],[97,19,.96],[104,19,.95],
            [108,6,.9],[114,5,.85],[115,0,.95]],14,
            ([h,r],t)=>at(h,r*cos(t),r*sin(t)));
        for(const s of [-1,1]){
            const a = at(13,0,21*s), b = at(53,0,21*s);
            decal("ELITE",s>0?a:b,s>0?b:a,11,.09,true);
            const base = dx<0 ? -1 : 1;
            path([at(1,base*30,s*5),at(-3,base*5,s*12),at(5,0,s*21),at(34,base*12,s*17),at(64,base*24,s*7)],2,.98);
        }
    }
    function casing(at, width, height, radius, depth, tone) {
        const u=width/2, v=height/2, r=radius;
        const corners=[[-u+r,-v],[u-r,-v],[u,-v+r],[u,v-r],[u-r,v],[-u+r,v],[-u,v-r],[-u,-v+r]];
        profile([[0,-depth],[1,-depth,tone],[1,0,tone],[0,0,tone]],8,([k,z],t)=>{
            const [x,y]=corners[round(t*8/tau)];
            return at(k*x,k*y,z);
        });
    }

    part = sections.edge;
    path([[657,305,-16],[662,318,-16],[700,319,-16],[704,310,0]],3,.92);
    tube([703,312,0],[703,304,0],9,9,.96);
    const edge = (x,y,z=0) => [705-y,293-z,x];
    casing(edge,30,46,4,11,1);
    casing((x,y,z)=>edge(x,y,z+.45),28,44,3,1,.89);
    casing((x,y,z)=>edge(x,y-1,z+.7),23,32,1,1,.05);
    for (const row of [-9,6,12]) {
        line(edge(-11,row,1),edge(11,row-4,1),.35);
    }
    for (const x of [-7,-2,6]) line(edge(x,-16,1),edge(x+3,14,1),.34);
    for(const s of [-1,1]) {
        for(const y of [-10,2]) tube(edge(15*s,y,-5),edge(15*s,y+5,-5),1.4,1.4,.71);
        tube(edge(5*s,23,-5),edge(10*s,23,-5),1,1,.55);
    }
    path([[-8,15],[-5,7],[3,5],[1,-3],[8,-7],[5,-15]].map(([x,y])=>edge(x,y,1.4)),.9,.99);
    path([[-4,5],[-2,1],[1,4],[-4,5]].map(([x,y])=>edge(x,y,2.5)),.7,.92);
    line(edge(-5,19,.7),edge(5,19,.7),.1,1.4);

    part = sections.radar;
    tube([316,305,0],[291,310,0],6,6,.97);
    const radar = (x,y,z=0) => [280+y*.15-z,307+y,x];
    casing(radar,23,52,5,15,.96);
    casing((x,y,z)=>radar(x,y,z+.5),21,50,5,1,.94);
    casing((x,y,z)=>radar(x,y-11,z+2),20,24,5,3,.73);
    casing((x,y,z)=>radar(x,y+12,z+1),18,19,4,1,.87);
    for (let i=-1;i<=1;i++) {
        tube(radar(0,-11+6*i,2),radar(0,-11+6*i,2.8),2.7,2.2,.06);
        for (const s of [-1,1]) line(radar(s*4,-11+6*i,2.4),radar(s*8,-11+6*i,2.4),.21,1.5);
    }
    line(radar(-5,14,1.1),radar(5,14,1.1),.4,1.2);

    part = sections["garmin-rally-rs110"];
    for (const side of [-1, 1]) {
        pivot = side;
        const at = (x, y, z) => [407 + 91*side + x, 614 + y, (70 + z)*side];
        tube(at(0,0,-32), at(0,0,-13), 4,3.4,.48);
        tube(at(0,0,-24), at(0,0,-18), 5,5,.92);
        tube(at(0,0,-18), at(0,0,17), 6,6,.94);
        tube(at(0,0,17), at(0,0,18), 4.7,4.4,.61);
        tube(at(0,0,18), at(0,0,18.4), 3.7,3.7,.96);
        if (side < 0) {
            for (const x of [-1.45, 1.45]) tube(at(x,0,18.4),at(x,0,18.75),.72,.72,.08,1,6);
        }
        const deck = (x, z, h) => at(x, -6-h, z);
        casing(deck, 19, 34, 3, 6, .95);
        casing((x,z,h) => deck(x,z,h+.6), 14, 32, 2, 1, .29);
        for (const s of [-1,1]) {
            tube(at(0,-6.7,13*s), at(0,-6.9,13*s), 1.15,1.15,.89,1,6);
            path([at(6,-3,14*s),at(14,-3,11*s),at(21,-4,7*s)],2.85,.98);
            path([at(-6,-3,14*s),at(-12,-2,12*s),at(-17,-1,10*s)],3.35,.96);
        }
        path([at(21,-4,-7),at(22,-8,-6),at(22,-8,6),at(21,-4,7)],2.8,.95);
        casing((x,z,h) => at(20+x,-10.6-h,z), 6, 17, 2, 3, .89);
        tube(at(-16,-1,-13),at(-16,-1,13),2,2,.38);
        casing((x,z,h) => at(-17+x,-7-h,z), 9, 19, 2, 9, .97);
        casing((x,z,h) => at(-15+x,-10-h,z), 7, 20, 1.8, 4, .91);
        line(at(-11.4,-9,-8),at(-11.4,-9,8),.42,1);
        tube(at(-21,0,0),at(-23,0,0),2.4,2,.52,1,6);
    }
    pivot = 0;
    const projected = points.map(() => [0,0,0]);
    let depth, ids, image, pixels, shades, w, h, scale;
    function palette() {
        const styles = getComputedStyle(canvas);
        const rgb = name => {
            const color = styles.getPropertyValue(name).trim().slice(1);
            const hex = color.length===3 ? [...color].map(c=>c+c).join("") : color;
            return hex.match(/../g).map(v=>parseInt(v,16));
        };
        const ink = rgb("--ink"), paper = rgb("--paper");
        shades = Array.from({length:6}, (_,i) => {
            const triplet = ink.map((v,j)=>round(paper[j]+(v-paper[j])*i/5));
            return new Uint32Array(new Uint8Array([...triplet,255]).buffer)[0];
        });
    }
    function resize() {
        const ratio = min(.85, 820/canvas.clientWidth, 620/canvas.clientHeight);
        w = canvas.width = max(1,round(canvas.clientWidth*ratio));
        h = canvas.height = max(1,round(canvas.clientHeight*ratio));
        depth = new Float32Array(w*h);
        ids = new Uint8Array(w*h);
        image = ctx.createImageData(w,h);
        pixels = new Uint32Array(image.data.buffer);
    }
    function pixel(x,y,z,tone,id) {
        const i = x+y*w;
        if (z < depth[i]) return;
        depth[i] = z;
        ids[i] = id;
        const grain = dither[(x&3)+(y&3)*4]/16;
        pixels[i] = shades[min(5,max(0,floor(tone*5+grain)))];
    }
    function triangle(a,b,c,tone,id) {
        const x0 = max(0,ceil(min(a[0],b[0],c[0]))), x1 = min(w-1,floor(max(a[0],b[0],c[0])));
        const y0 = max(0,ceil(min(a[1],b[1],c[1]))), y1 = min(h-1,floor(max(a[1],b[1],c[1])));
        if (x1<x0 || y1<y0) return;
        const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2];
        const u=c[0]-a[0], v=c[1]-a[1], z=c[2]-a[2];
        const det=dx*v-dy*u;
        if (Math.abs(det)<.00001) return;
        const nx=dy*z-dz*v, ny=dz*u-dx*z;
        const light = Math.sign(det)*(-.38*nx-.83*ny+.4*det)/hypot(nx,ny,det);
        const shade = tone<.1 ? tone : tone-.29*light+.065;
        for(let y=y0; y<=y1; y++){
            const yy = y-a[1];
            let left=x0, right=x1;
            if (x1-x0>12) {
                let lo=Infinity, hi=-Infinity;
                if (dy && yy*(yy-dy)<=0) lo=hi=a[0]+yy*dx/dy;
                if (v && yy*(yy-v)<=0) {
                    const edge=a[0]+yy*u/v;
                    lo=min(lo,edge); hi=max(hi,edge);
                }
                if (v!==dy && (yy-dy)*(yy-v)<=0) {
                    const edge=b[0]+(yy-dy)*(u-dx)/(v-dy);
                    lo=min(lo,edge); hi=max(hi,edge);
                }
                left=max(left,ceil(lo)); right=min(right,floor(hi));
            }
            for(let x=left; x<=right; x++){
                const xx=x-a[0];
                const s=(xx*v-yy*u)/det, t=(yy*dx-xx*dy)/det;
                if (s>=-.00001 && t>=-.00001 && s+t<=1.00001) pixel(x,y,a[2]+s*dz+t*z,shade,id);
            }
        }
    }
    function stroke(a,b,tone,width,id) {
        const n=ceil(max(1,Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1])));
        const r=floor(width*scale/2);
        for(let j=0;j<=n;j++){
            const t=j/n;
            const x=round(a[0]+t*(b[0]-a[0])), y=round(a[1]+t*(b[1]-a[1]));
            const z=a[2]+t*(b[2]-a[2]);
            for(let row=max(0,y-r);row<=min(h-1,y+r);row++)
                for(let col=max(0,x-r);col<=min(w-1,x+r);col++) pixel(col,row,z,tone,id);
        }
    }
    function draw({yaw,pitch,zoom,center,phase}) {
        if(!w || !h) return;
        const cy=cos(yaw), sy=sin(yaw), cp=cos(pitch), sp=sin(pitch);
        const crankC=cos(phase), crankS=sin(phase), rimC=cos(phase*3), rimS=sin(phase*3);
        scale=min(w/1000,h/(630+Math.abs(sy*sp)*236))*zoom;
        function project(x,y,z,out) {
            x-=center[0]; y-=center[1]; z-=center[2];
            const d=z*cy-x*sy;
            out[0]=w/2+scale*(x*cy+z*sy);
            out[1]=h/2+scale*(y*cp+d*sp);
            out[2]=scale*(d*cp-y*sp);
        }
        depth.fill(-Infinity); ids.fill(0); pixels.fill(0);
        for(let i=0;i<points.length;i++){
            const p=points[i];
            let {x,y,z,pivot}=p;
            if (pivot === 1 || pivot === -1) {
                // Each pedal orbits the crank but stays level on its own axle.
                x += pivot*91*(crankC-1);
                y += pivot*91*crankS;
            } else if(pivot && phase){
                const crank=pivot===407;
                const xc=crank?crankC:rimC, xs=crank?crankS:rimS, yc=crank?614:576;
                const dx=x-pivot, dy=y-yc;
                x=pivot+dx*xc-dy*xs;
                y=yc+dx*xs+dy*xc;
            }
            project(x,y,z,projected[i]);
        }
        const shadow=[0,0,0];
        if (pitch>=0) {
            for (let x=90;x<840;x+=3) {
                const density = .08+.27*Math.exp(-Math.pow((Math.abs(x-464)-268)/58,2));
                for (let z=-35;z<=35;z+=3) {
                    project(x,761,z,shadow);
                    const col=round(shadow[0]), row=round(shadow[1]);
                    if(col>=0 && row>=0 && col<w && row<h && dither[(col&3)+(row&3)*4] < density*(16-Math.abs(z)*.48))
                        pixel(col,row,-1e5,.55,0);
                }
            }
        }
        for(const [a,b,c,tone,id] of faces) triangle(projected[a],projected[b],projected[c],tone,id);
        for(const [a,b,tone,width,id] of lines) stroke(projected[a],projected[b],tone,width,id);
        ctx.putImageData(image,0,0);
        return ([x,y,z]) => {
            const p=[];
            project(x,y,z,p);
            return [p[0]/w,p[1]/h];
        };
    }
    function pick(x,y) {
        let best=Infinity, hit=0;
        const r=canvas.clientWidth<440?10:7;
        for(let j=max(0,round(y*h)-r);j<=min(h-1,round(y*h)+r);j++){
            for(let i=max(0,round(x*w)-r);i<=min(w-1,round(x*w)+r);i++){
                const id=ids[j*w+i];
                if(!id) continue;
                const distance=(x*w-i)**2+(y*h-j)**2;
                if(distance<best){best=distance;hit=id;}
            }
        }
        return hit;
    }
    palette();
    return { palette, resize, draw, pick };
}
