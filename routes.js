function mountRoutes(host) {
    const rides = [
        { key: "south", name: "Southern Walnut Creek Trail", outAndBack: true },
        { key: "north", name: "Northern Walnut Creek Trail", outAndBack: true },
        { key: "bonnell", name: "Downtown & Mt. Bonnell", outAndBack: false },
    ].map(ride => ({
        ...ride, ...austinMap[ride.key],
        kind: ride.outAndBack ? "Out and back" : "Loop",
    }));
    const profile = "https://www.strava.com/athletes/1096405167";
    const bar = host.previousElementSibling;
    bar.insertAdjacentHTML("beforeend", `
        <h2>Austin, TX</h2>
        <a class="strava" href="${profile}" target="_blank" rel="noreferrer">Strava ↗</a>`);
    host.innerHTML = `
        <div class="route-app">
            <aside class="routes-panel">
                <div class="routes-list" role="group" aria-label="Favorite bike routes"></div>
                <div class="route-stops">
                    <h3>Along the way</h3>
                    <ol></ol>
                </div>
            </aside>
            <div class="route-chart">
                <div class="route-map">
                    <canvas tabindex="0" aria-label="Ride map. Arrow keys pan, plus and minus zoom, and Home fits the route."></canvas>
                    <div class="route-rider" hidden><svg aria-hidden="true"><use href="#art-leaving-the-screen"/></svg><span aria-hidden="true"></span></div>
                    <div class="route-north" aria-hidden="true">N<svg viewBox="0 0 18 22"><path d="M9 0 18 22 9 17 0 22Z"/><path class="light" d="M10 6v10l5 3Z"/></svg></div>
                    <div class="route-tools">
                        <button aria-label="Zoom in" title="Zoom in">+</button>
                        <button aria-label="Zoom out" title="Zoom out">−</button>
                        <button aria-label="Fit route" title="Fit route"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 1H6V3H3V6H1ZM10 1H15V6H13V3H10ZM1 10H3V13H6V15H1ZM13 10H15V15H10V13H13ZM6 6H10V10H6Z"/></svg></button>
                    </div>
                    <span class="route-scale"></span>
                </div>
                <div class="route-profile">
                    <div class="route-stats">
                        <span>Elevation <strong class="route-height"></strong></span>
                        <span>Total gain <strong class="route-gain"></strong></span>
                    </div>
                    <div class="route-plot" aria-hidden="true">
                        <div class="route-ticks"><span></span><span></span></div>
                        <div class="route-graph">
                            <canvas></canvas>
                            <i></i>
                        </div>
                    </div>
                </div>
                <div class="route-player">
                    <button class="route-play" aria-pressed="false">Ride</button>
                    <input type="range" min="0" max="1000" value="0" aria-label="Position along ride">
                    <output></output>
                </div>
            </div>
        </div>`;
    const $ = selector => host.querySelector(selector);
    const canvas = $(".route-map canvas");
    const ctx = canvas.getContext("2d");
    const rider = $(".route-rider");
    const graph = $(".route-graph");
    const chart = graph.querySelector("canvas");
    const cursor = graph.querySelector("i");
    const altitude = $(".route-height");
    const play = $(".route-play");
    const slider = $(".route-player input");
    const list = $(".routes-list");
    const stops = $(".route-stops ol");
    const tools = $(".route-tools").children;
    const layers = {};
    for (const key of ["streets", "arteries", "highways", "water", "creeks", "parks"]) {
        layers[key] = new Path2D(austinMap[key]);
    }
    const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
    const distance = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
    const letter = index => String.fromCharCode(65 + index);
    let width, height, fitScale, center, bounds, zoom, ride, route, path, lengths, progress;
    let frame, lastTick, drag, markers = [], ink, paper, parkFill, waterFill;
    let heights, low, high, inspecting = false;
    const scale = () => fitScale * zoom;
    const screen = ([x,y]) => [width/2 + (x-center[0])*scale(), height/2 + (y-center[1])*scale()];
    const world = ([x,y]) => [center[0]+(x-width/2)/scale(), center[1]+(y-height/2)/scale()];

    function pattern(w, h, rects) {
        const tile = document.createElement("canvas");
        tile.width = w;
        tile.height = h;
        const pen = tile.getContext("2d");
        pen.fillStyle = ink;
        for (const rect of rects) pen.fillRect(...rect);
        return ctx.createPattern(tile, "repeat");
    }

    function colors() {
        const styles = getComputedStyle(host);
        ink = styles.getPropertyValue("--ink").trim();
        paper = styles.getPropertyValue("--paper").trim();
        parkFill = pattern(5,5,[[0,0,1,1],[3,3,1,1]]);
        waterFill = pattern(11,6,[[0,0,7,1],[4,3,7,1]]);
    }

    function buildProfile() {
        const outward = routeElevations[ride.key];
        heights = ride.outAndBack ? outward.concat(outward.slice(0,-1).reverse()) : outward;
        low = Math.floor(Math.min(...heights)/10)*10;
        high = Math.ceil(Math.max(...heights)/10)*10;
        const gain = heights.slice(1).reduce((sum,h,i)=>sum+Math.max(0,h-heights[i]),0);
        $(".route-gain").textContent = gain.toLocaleString("en-US")+" ft";
        $(".route-ticks span:first-child").textContent = high+"′";
        $(".route-ticks span:last-child").textContent = low+"′";
        slider.setAttribute("aria-description", "Elevation ranges from "+Math.min(...heights)+" to "+Math.max(...heights)+" feet. Total gain "+gain+" feet.");
        drawProfile();
    }

    function heightAt(fraction) {
        const offset = fraction * (heights.length-1);
        const index = Math.floor(offset);
        const current = heights[index];
        const next = heights[index+1] ?? current;
        return current + (next-current) * (offset-index);
    }

    function drawProfile() {
        const w = chart.width = graph.clientWidth;
        const h = chart.height = graph.clientHeight;
        if (!w || !h) return;
        const pen = chart.getContext("2d");
        pen.fillStyle = ink;
        pen.globalAlpha = .35;
        for (let x=0; x<w; x+=5) {
            for (const y of [0, Math.floor(h/2), h-1]) pen.fillRect(x,y,2,1);
        }
        pen.globalAlpha = 1;
        pen.beginPath();
        for (let i=0; i<heights.length; i++) {
            const x = Math.round((w-1)*i/(heights.length-1));
            const y = Math.round((h-1)*(high-heights[i])/(high-low));
            pen.lineTo(x,y);
        }
        pen.strokeStyle = ink;
        pen.lineWidth = 1.8;
        pen.lineJoin = "round";
        pen.stroke();
        pen.lineTo(w,h);
        pen.lineTo(0,h);
        pen.fillStyle = pattern(4,4,[[0,0,1,1],[2,2,1,1]]);
        pen.fill();
    }

    function fit() {
        if (!width || !height) return;
        const xs = ride.line.map(p=>p[0]), ys = ride.line.map(p=>p[1]);
        const minX = Math.min(...xs), maxX = Math.max(...xs);
        const minY = Math.min(...ys), maxY = Math.max(...ys);
        bounds = [[minX,maxX],[minY,maxY]];
        center = [(minX+maxX)/2,(minY+maxY)/2];
        fitScale = Math.min((width-Math.min(124,width*.29))/(maxX-minX), (height-Math.min(94,height*.30))/(maxY-minY));
        zoom = 1;
        draw();
    }

    function draw() {
        if (!width || !height) return;
        center = center.map((v,i)=>clamp(v,...bounds[i]));
        canvas.style.touchAction = zoom===1 && host.scrollHeight>host.clientHeight ? "pan-y" : "none";
        const k = scale();
        const [left,top] = screen([0,0]);
        ctx.fillStyle = paper;
        ctx.fillRect(0,0,width,height);
        ctx.save();
        ctx.translate(left,top);
        ctx.scale(k,k);
        ctx.lineCap = ctx.lineJoin = "round";
        function stroke(line, color, size, alpha = 1) {
            ctx.globalAlpha = alpha;
            ctx.lineWidth = size/k;
            ctx.strokeStyle = color;
            ctx.stroke(line);
        }
        function fill(layer, texture, tint) {
            ctx.fillStyle = ink;
            ctx.globalAlpha = tint;
            ctx.fill(layer, "evenodd");
            texture.setTransform(new DOMMatrix().scale(1/k));
            ctx.globalAlpha = .59;
            ctx.fillStyle = texture;
            ctx.fill(layer, "evenodd");
        }
        fill(layers.parks, parkFill, .08);
        stroke(layers.parks, ink, .7, .28);
        stroke(layers.creeks, ink, 1.4, .42);
        fill(layers.water, waterFill, .19);
        stroke(layers.water, ink, 1, .55);
        stroke(layers.streets, ink, zoom>2 ? 1.3 : .82, .19);
        stroke(layers.arteries, ink, 1.5, .32);
        stroke(layers.highways, ink, 3.2, .45);
        stroke(layers.highways, paper, 1.6);
        stroke(path, paper, 8);
        stroke(path, ink, 4);
        ctx.restore();
        placeMarkers();
        const miles = [5,2,1,.5,.25,.1,.05].find(m=>m*160.93*k < width*.24) || .025;
        const bar = $(".route-scale");
        bar.textContent = miles+" mi";
        bar.style.width = Math.round(miles*160.93*k)+"px";
        showPosition();
    }

    function placeMarkers() {
        const compact = width<475;
        const short = {"Walnut Creek Sports Park":"Sports Park", "Balcones District Park":"Balcones Park", "Walnut Creek Metro Park":"Walnut Creek Park"};
        const tiny = height<180 && zoom===1;
        const size = compact ? 11 : 13;
        const occupied = [[0,0,40,65],[width-55,0,width,120],[0,height-37,100,height]];
        const clear = ([x,y,r,b]) => x>3 && r<width-3 && y>3 && b<height-3 &&
            !occupied.some(([a,c,d,e])=>r>a && x<d && b>c && y<e);
        ctx.font = "bold "+size+"px Geneva, Arial, sans-serif";
        ctx.textBaseline = "middle";
        markers = ride.stops.map(([name,i],j) => {
            const [x,y] = screen(route[i]);
            occupied.push([x-13,y-13,x+13,y+13]);
            return { name: compact && zoom===1 ? short[name] || name : name, x, y, tag:letter(j) };
        });
        const screenLine = ride.line.map(screen);
        for (const {name,x,y,tag} of markers) {
            if (x<0 || x>width || y<0 || y>height) continue;
            if (tiny && tag!=="A" && !(ride.outAndBack && tag===markers.at(-1).tag)) {
                ctx.fillStyle = ink;
                ctx.fillRect(x-5,y-5,10,10);
                ctx.fillStyle = paper;
                ctx.fillRect(x-3,y-3,6,6);
                continue;
            }
            const w = ctx.measureText(name).width+9;
            const options = [[x+16,y-10],[x-w-16,y-10],[x-w/2,y-37],[x-w/2,y+17],
                [x-w-10,y-37],[x+10,y-37],[x-w-10,y+17],[x+10,y+17],
                [x-w/2,y-54],[x-w/2,y+34],[x-w-5,y-54],[x+5,y-54],[x-w-5,y+34],[x+5,y+34]];
            const label = options.map(([u,v])=>[clamp(u,5,width-w-5),clamp(v,4,height-24)]).find(([u,v])=>clear([u,v,u+w,v+20]) &&
                !screenLine.some(([px,py])=>px>=u-3 && px<=u+w+3 && py>=v-3 && py<=v+23));
            if (label) {
                const [u,v] = label;
                occupied.push([u,v,u+w,v+20]);
                ctx.fillStyle = paper;
                ctx.fillRect(u,v,w,20);
                ctx.fillStyle = ink;
                ctx.fillText(name,u+4,v+11);
            }
            ctx.fillStyle = paper;
            ctx.fillRect(x-12,y-12,24,24);
            ctx.fillStyle = ink;
            ctx.fillRect(x-10,y-10,20,20);
            ctx.fillStyle = paper;
            ctx.fillText(tag,x-ctx.measureText(tag).width/2,y+1);
        }
    }

    function showPosition(position = progress) {
        const target = position*lengths.at(-1);
        let end = lengths.findIndex(value=>value>=target);
        end = Math.max(1,end);
        const a = route[end-1], b = route[end];
        const fraction = (target-lengths[end-1])/(lengths[end]-lengths[end-1]);
        const [x,y] = screen([a[0]+(b[0]-a[0])*fraction, a[1]+(b[1]-a[1])*fraction]);
        const value = heightAt(position);
        const heightText = Math.round(value)+" ft";
        altitude.textContent = rider.querySelector("span").textContent = heightText;
        cursor.style.left = position*100+"%";
        cursor.style.setProperty("--level",(high-value)/(high-low)*100+"%");
        rider.hidden = !position && !frame && !inspecting;
        rider.style.transform = "translate("+Math.round(x-17)+"px,"+Math.round(y-17)+"px)";
        rider.classList.toggle("below",y<43);
        const mileage = (position*ride.miles).toFixed(1)+" / "+ride.miles.toFixed(1)+" mi";
        $(".route-player output").textContent = mileage;
        if (!inspecting) {
            slider.value = Math.round(position*1000);
            slider.setAttribute("aria-valuetext",mileage+", elevation "+heightText);
        }
        const returning = ride.outAndBack && position>.5;
        const along = returning ? lengths.at(-1)-target : target;
        const active = returning
            ? ride.stops.findIndex(([,i]) => lengths[i] >= along - .01)
            : !ride.outAndBack && position === 1 ? 0 : ride.stops.findLastIndex(([,i]) => along + .01 >= lengths[i]);
        for (const [i,button] of [...stops.querySelectorAll("button")].entries()) {
            button.classList.toggle("visited",i===active && (position>0 || frame));
        }
    }

    function pause() {
        inspecting = false;
        cancelAnimationFrame(frame);
        frame = 0;
        play.textContent = "Ride";
        play.setAttribute("aria-pressed","false");
    }
    function tick(now) {
        progress = Math.min(1,progress+(now-lastTick)/9000);
        lastTick = now;
        showPosition();
        if (progress===1) pause();
        else frame = requestAnimationFrame(tick);
    }
    play.onclick = () => {
        if (frame) return pause();
        inspecting = false;
        if (progress===1) progress=0;
        fit();
        play.textContent = "Pause";
        play.setAttribute("aria-pressed","true");
        lastTick = performance.now();
        frame = requestAnimationFrame(tick);
    };
    function seek(position) {
        pause();
        progress = position;
        if (zoom!==1 || center.some((v,i)=>v!==(bounds[i][0]+bounds[i][1])/2)) fit();
        else showPosition();
    }
    slider.oninput = () => seek(slider.valueAsNumber/1000);

    function endPreview() {
        if (!inspecting) return;
        inspecting = false;
        showPosition();
    }
    function preview(position) {
        if (frame) return;
        inspecting = true;
        showPosition(position);
    }
    function graphPosition(e) {
        const rect = graph.getBoundingClientRect();
        return clamp((e.clientX-rect.left)/rect.width,0,1);
    }
    graph.onpointerdown = e=>{
        if (!e.isPrimary || e.button!==0) return;
        graph.setPointerCapture(e.pointerId);
        seek(graphPosition(e));
    };
    graph.onpointermove = e=>{
        if (!e.isPrimary) return;
        if (graph.hasPointerCapture(e.pointerId)) seek(graphPosition(e));
        else if (e.pointerType==="mouse") preview(graphPosition(e));
    };
    graph.onpointerleave = endPreview;
    graph.onpointercancel = endPreview;

    function routePosition([x,y]) {
        let nearest = 10, position;
        let a = screen(ride.line[0]);
        for (let i=1; i<ride.line.length; i++) {
            const b = screen(ride.line[i]);
            const dx = b[0]-a[0], dy = b[1]-a[1];
            const t = clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1);
            const gap = Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t);
            if (gap<nearest) {
                nearest = gap;
                const along = (lengths[i-1]+(lengths[i]-lengths[i-1])*t)/lengths.at(-1);
                position = ride.outAndBack && progress>.5 ? 1-along : along;
            }
            a = b;
        }
        return position;
    }

    function goTo(index) {
        pause();
        const stop = ride.stops[index][1];
        progress = lengths[stop]/lengths.at(-1);
        center = [...route[stop]];
        zoom = 2.5;
        draw();
    }
    function select(item) {
        pause();
        ride = item;
        progress = 0;
        route = ride.outAndBack ? ride.line.concat(ride.line.slice(0,-1).reverse()) : ride.line;
        path = new Path2D("M"+ride.line.join(" "));
        lengths = [0];
        for (let i=1; i<route.length; i++) lengths.push(lengths[i-1]+distance(route[i-1],route[i]));
        buildProfile();
        [...list.children].forEach((button,i)=>button.setAttribute("aria-pressed",String(rides[i]===ride)));
        stops.replaceChildren();
        ride.stops.forEach(([name],i)=>{
            const row = document.createElement("li");
            const button = document.createElement("button");
            button.innerHTML = `<span>${letter(i)}</span>${name}`;
            if (ride.outAndBack && i === ride.stops.length - 1) {
                const mileage = document.createElement("small");
                mileage.textContent = ride.miles / 2 + " mi";
                button.append(mileage);
            }
            button.onclick = () => goTo(i);
            row.append(button);
            stops.append(row);
        });
        bar.querySelector(".strava").setAttribute("aria-label","Open Ethan’s Strava profile from "+ride.name);
        canvas.setAttribute("aria-description",ride.name+", "+ride.kind+". "+ride.stops.map(s=>s[0]).join(", "));
        fit();
    }

    for (const item of rides) {
        const button = document.createElement("button");
        const x = item.line.map(p=>p[0]), y = item.line.map(p=>p[1]);
        const w = Math.max(...x)-Math.min(...x), h = Math.max(...y)-Math.min(...y);
        button.innerHTML = `<svg viewBox="${Math.min(...x)-12} ${Math.min(...y)-12} ${w+24} ${h+24}" aria-hidden="true">
            <path d="M${item.line.join(" ")}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
            <span><strong>${item.name}</strong><small>${item.key === "south" ? "" : "≈ "}${item.miles} mi<span>${item.kind}</span></small></span>`;
        button.onclick = () => select(item);
        list.append(button);
    }
    function changeZoom(factor, focus = [width/2,height/2]) {
        pause();
        const before = world(focus);
        zoom = clamp(zoom*factor,1,6);
        if (zoom===1) return fit();
        const after = world(focus);
        center = center.map((v,i)=>v+before[i]-after[i]);
        draw();
    }
    tools[0].onclick = () => changeZoom(1.5);
    tools[1].onclick = () => changeZoom(1/1.5);
    tools[2].onclick = fit;
    const pointer = e => {
        const rect = canvas.getBoundingClientRect();
        return [e.clientX-rect.left,e.clientY-rect.top];
    };
    canvas.onwheel = e => {
        if (e.ctrlKey || e.metaKey || (zoom===1 && host.scrollHeight>host.clientHeight)) return;
        e.preventDefault();
        changeZoom(Math.exp(-clamp(e.deltaY,-75,75)*.004),pointer(e));
    };
    canvas.onpointerdown = e=>{
        if (!e.isPrimary || e.button!==0) return;
        endPreview();
        drag = {start:pointer(e), center, moved:false};
        canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = e=>{
        const p = pointer(e);
        if (!drag || !canvas.hasPointerCapture(e.pointerId)) {
            const pin = markers.some(m=>distance([m.x,m.y],p)<15);
            canvas.classList.toggle("over-pin",pin);
            if (e.pointerType==="mouse" && !frame) {
                const position = routePosition(p);
                if (position == null) endPreview();
                else preview(position);
            }
            return;
        }
        if (!drag.moved && distance(drag.start,p)<4) return;
        if (!drag.moved) pause();
        drag.moved = true;
        center = drag.center.map((v,i)=>v+(drag.start[i]-p[i])/scale());
        draw();
    };
    canvas.onpointerup = e=>{
        if (!drag || !e.isPrimary) return;
        const p = pointer(e);
        let match = -1, nearest = 17;
        markers.forEach((m,i)=>{
            const d = distance([m.x,m.y],p);
            if (d<nearest) { match = i; nearest = d; }
        });
        if (!drag.moved && match>=0) goTo(match);
        else if (!drag.moved) {
            const position = routePosition(p);
            if (position != null) seek(position);
        }
        drag = null;
    };
    canvas.onpointerleave = endPreview;
    canvas.onlostpointercapture = ()=>{ drag=null; };
    canvas.onkeydown = e=>{
        const shift = {ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
        if (shift) {
            pause();
            center = center.map((v,i)=>v+shift[i]*48/scale());
            draw();
        } else if (e.key==="+" || e.key==="=") changeZoom(1.5);
        else if (e.key==="-") changeZoom(1/1.5);
        else if (e.key==="Home") fit();
        else return;
        e.preventDefault();
    };
    const resize = new ResizeObserver(()=>{
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        const ratio = Math.min(devicePixelRatio,2);
        canvas.width = Math.round(width*ratio);
        canvas.height = Math.round(height*ratio);
        ctx.setTransform(ratio,0,0,ratio,0,0);
        drawProfile();
        fit();
    });
    const theme = new MutationObserver(()=>{ colors(); drawProfile(); draw(); });
    colors();
    select(rides[0]);
    resize.observe(canvas);
    theme.observe(document.documentElement,{attributeFilter:["data-theme"]});
    return ()=>{
        pause();
        theme.disconnect();
        resize.disconnect();
    };
}
