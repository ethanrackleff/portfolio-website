function mountBikes(host) {
    const home = { yaw: -.16, pitch: .09, zoom: 1, center: [464,498,0] };
    const parts = [
        {
            name: "Frameset", title: "SuperSix EVO 5", at: [532,471,16],
            copy: "Black carbon, white lettering and a low front end. The stem sits directly on the headset cover with no spacers.",
            view: { yaw: -.3, pitch: .13, zoom: 1.36, center: [476,460,0] },
            icon: "M3 17 8 7 14 17H3L8 7H19L14 17M17 4 22 17M5 5H10",
        },
        {
            name: "Wheels", title: "Vision SC45", at: [835,457,7],
            copy: "The carbon rims are 45 mm deep. Look through the spokes on the other side to see the disc brake rotors.",
            view: { yaw: -2.64, pitch: .17, zoom: 1.44, center: [711,567,0] },
            icon: "M12 2A10 10 0 1 1 11.99 2M12 3V21M3 12H21M6 6 18 18M6 18 18 6",
        },
        {
            name: "Drivetrain", title: "Shimano 105 Di2", at: [405,615,41],
            copy: "Electronic shifting, two chainrings and a 12-speed cassette. Press Pedal to follow the crank and both wheels in motion.",
            view: { yaw: -.25, pitch: .18, zoom: 2.22, center: [339,606,22] },
            icon: "M10 5A7 7 0 1 1 9.99 5M10 12H22M10 9V15M10 2V5M3 5 5 7M1 12H3M3 19 5 17M10 19V22M15 17 17 19M15 7 17 5",
        },
        {
            name: "Computer", title: "Garmin Edge 550", at: [701,297,0],
            copy: "Mounted out front, between the hoods. The Edge puts the route, ride data and alerts from the rear radar in one place.",
            view: { yaw: 1.24, pitch: 1.14, zoom: 5, center: [699,299,0] },
            icon: "M6 2H18V22H6ZM9 6H15V14H9ZM10 18H14",
        },
        {
            name: "Rear radar", title: "Garmin Varia RearVue 820", at: [285,301,6],
            copy: "The radar and tail light sit behind the seatpost. Approaching traffic shows up on the Edge at the handlebars.",
            view: { yaw: 1.23, pitch: .15, zoom: 4.32, center: [295,303,0] },
            icon: "M10 3H15V21H10ZM11 8H14M6 7Q2 12 6 17M19 7Q23 12 19 17",
        },
        {
            name: "Bottles", title: "Elite bottles × 2", at: [505,461,19],
            copy: "Two lightweight black bottles with high-flow valves. One sits on the seat tube and the other follows the down tube.",
            view: { yaw: -.29, pitch: .21, zoom: 2.53, center: [460,485,0] },
            icon: "M5 6H11L12 9V21H4V9ZM5 3H11M7 2H9M15 6H20L21 9V21H15ZM15 3H20M5 12H11M16 12H20",
        },
    ];
    const bar = host.previousElementSibling;
    bar.insertAdjacentHTML("beforeend", `
        <h2>Cannondale SuperSix EVO 5</h2>
        <a href="https://www.strava.com/athletes/1096405167" class="strava" target="_blank" rel="noreferrer" aria-label="View Ethan’s profile on Strava">Strava ↗</a>`);
    host.innerHTML = `
        <div class="bike-room">
            <section class="bike-stage" aria-label="Interactive bicycle">
                <canvas tabindex="0" aria-label="SuperSix EVO 5. Drag or use arrow keys to turn. Plus and minus zoom. Choose a part for a close-up."></canvas>
                <div class="bike-marker" hidden></div>
                <div class="bike-angle" aria-hidden="true"></div>
                <div class="bike-toolbar">
                    <button data-action="spin" aria-pressed="false">Spin</button>
                    <button data-action="pedal" aria-pressed="false">Pedal</button>
                    <button data-action="out" aria-label="Zoom out">−</button>
                    <button data-action="in" aria-label="Zoom in">+</button>
                    <button data-action="reset">Reset</button>
                </div>
            </section>
            <aside class="bike-parts" aria-label="Bike components">
                <h3>Parts</h3>
                <div class="bike-choices"></div>
                <section class="bike-description" aria-live="polite"><h4></h4><p></p></section>
            </aside>
            <footer class="bike-footer">
                <span>Drag to rotate · Select a part to inspect</span>
                <button aria-expanded="false" aria-controls="ride-note">Ride notes</button>
            </footer>
            <section class="ride-note" id="ride-note" hidden>
                <div class="title-bar">
                    <button class="close" aria-label="Close ride notes"></button>
                    <h3 class="window-title">Ride notes</h3>
                </div>
                <article class="reading" tabindex="0"></article>
            </section>
        </div>`;
    const $ = selector => host.querySelector(selector);
    const canvas = $("canvas"), marker = $(".bike-marker");
    const heading = $(".bike-description h4"), text = $(".bike-description p"), angle = $(".bike-angle");
    const controls = Object.fromEntries([...host.querySelectorAll("[data-action]")].map(b=>[b.dataset.action,b]));
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const model = createBikeModel(canvas);
    const camera = { ...home, phase: 0 };
    const tau = Math.PI*2;
    const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
    let selected, hover, drag, project, transition, frame, last = 0, spin = false, pedal = false;
    const buttons = parts.map(part => {
        const button = document.createElement("button");
        button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${part.icon}"/></svg>${part.name}`;
        button.setAttribute("aria-label", "Inspect " + part.title);
        button.onclick = () => inspect(part);
        button.onpointerenter = e => { if(e.pointerType !== "touch") preview(part); };
        button.onpointerleave = () => preview();
        button.onfocus = e => { if(e.target.matches(":focus-visible")) preview(part); };
        button.onblur = () => preview();
        $(".bike-choices").append(button);
        return button;
    });

    function label() {
        const part = hover || selected;
        if (!part || part === selected || !project || transition || drag) {
            marker.hidden = true;
            return;
        }
        const [x,y] = project(part.at);
        const px = x*canvas.clientWidth, py = y*canvas.clientHeight;
        marker.hidden = x<0 || x>1 || y<0 || y>1;
        marker.textContent = part.title;
        marker.style.left = px+"px";
        marker.style.top = py+"px";
        marker.style.setProperty("--shift", clamp(-marker.offsetWidth/2,8-px,canvas.clientWidth-marker.offsetWidth-8)+"px");
        marker.classList.toggle("below",py<62);
    }

    function preview(part) {
        hover = part;
        const item = hover || selected;
        buttons.forEach((button,i) => {
            button.classList.toggle("pointed", parts[i] === hover);
            button.setAttribute("aria-pressed",String(parts[i] === selected));
        });
        heading.textContent = item?.title || "My road bike";
        text.textContent = item?.copy || "A low cockpit, two bottles and a radar paired with the computer up front. Turn the bike to see how it all fits together.";
        label();
    }

    function paint() {
        project = model.draw(camera);
        angle.textContent = Math.round(camera.yaw*360/tau)%360 + "°  /  " + camera.zoom.toFixed(1) + "×";
        label();
    }
    function schedule() {
        if (!frame) frame = requestAnimationFrame(animate);
    }
    function animate(now) {
        frame = 0;
        if (now-last>=32 || transition) {
            const elapsed = Math.min(now-last,80);
            last = now;
            if (transition) {
                const {start,from,to} = transition;
                const progress = 1-Math.pow(1-clamp((now-start)/370,0,1),3);
                for (const key of ["yaw","pitch","zoom"]) camera[key] = from[key]+(to[key]-from[key])*progress;
                camera.center = to.center.map((v,i)=>from.center[i]+(v-from.center[i])*progress);
                if (progress===1) transition = null;
            } else if (spin && !drag && !hover) camera.yaw = (camera.yaw+elapsed*.00042)%tau;
            if (pedal) camera.phase = (camera.phase+elapsed*.0025)%tau;
            paint();
        }
        if (spin || pedal || transition) schedule();
    }
    function motion(turn, ride) {
        spin = turn;
        pedal = ride;
        controls.spin.setAttribute("aria-pressed", String(spin));
        controls.pedal.setAttribute("aria-pressed", String(pedal));
        if (spin || pedal) schedule();
    }
    function inspect(part) {
        selected = part === selected ? undefined : part;
        motion(false, pedal);
        const view = selected?.view || home;
        const yaw = view.yaw+tau*Math.round((camera.yaw-view.yaw)/tau);
        const to = { ...view, yaw };
        if (reduced.matches) {
            transition = null;
            Object.assign(camera,to);
            paint();
        } else {
            transition = { from:{...camera}, to, start:performance.now() };
            schedule();
        }
        preview();
    }
    function reset() {
        motion(false,false);
        camera.phase = 0;
        inspect();
    }
    function zoom(factor) {
        transition = null;
        camera.zoom = clamp(camera.zoom*factor,.62,5);
        paint();
    }
    controls.reset.onclick = reset;
    controls.in.onclick = () => zoom(1.22);
    controls.out.onclick = () => zoom(1/1.22);
    controls.spin.onclick = () => motion(!spin,pedal);
    controls.pedal.onclick = () => motion(spin,!pedal);

    function hit(event) {
        const box = canvas.getBoundingClientRect();
        return parts[model.pick((event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height)-1];
    }
    canvas.onpointerdown = event => {
        if (event.button!==0 || !event.isPrimary) return;
        drag = { x:event.clientX,y:event.clientY,yaw:camera.yaw,pitch:camera.pitch };
        canvas.setPointerCapture(event.pointerId);
    };
    canvas.onpointermove = event => {
        if (!event.isPrimary) return;
        if (!drag) {
            const part = hit(event);
            if (hover!==part && !transition) preview(part);
            return;
        }
        const x = event.clientX-drag.x, y = event.clientY-drag.y;
        if (!drag.moved && Math.hypot(x,y)<4) return;
        if (!drag.moved) {
            transition = null;
            motion(false,pedal);
            preview();
            drag.moved = true;
        }
        camera.yaw = drag.yaw+x*5.3/canvas.clientWidth;
        camera.pitch = clamp(drag.pitch+y*3/canvas.clientHeight,-1.27,1.36);
        paint();
    };
    canvas.onpointerup = event => {
        if (!drag || !event.isPrimary) return;
        const tap = !drag.moved;
        drag = null;
        if (tap) inspect(hit(event));
        else label();
    };
    canvas.onlostpointercapture = () => { drag = null; label(); };
    canvas.onpointerleave = () => { if (!drag) preview(); };
    canvas.onwheel = event => {
        if (event.ctrlKey || event.metaKey || !event.deltaY) return;
        event.preventDefault();
        zoom(Math.exp(-clamp(event.deltaY,-75,75)*.003));
    };
    canvas.onkeydown = event => {
        const key = event.key;
        if (key.startsWith("Arrow")) {
            transition = null;
            motion(false,pedal);
            camera.yaw += key === "ArrowRight" ? .2 : key === "ArrowLeft" ? -.2 : 0;
            camera.pitch = clamp(camera.pitch + (key === "ArrowUp" ? .15 : key === "ArrowDown" ? -.15 : 0),-1.27,1.36);
            paint();
        } else if (key==="+" || key==="=") zoom(1.22);
        else if (key==="-") zoom(1/1.22);
        else if (key==="Home") reset();
        else return;
        event.preventDefault();
    };

    const note = $(".ride-note"), toggle = $(".bike-footer button");
    const reading = note.querySelector("article");
    const file = desktopData.notes.find(entry=>entry.key==="bikes");
    reading.append(renderMarkdown(file.markdown,file.source));
    reading.querySelector("h1")?.remove();
    function showNote(open) {
        note.hidden = !open;
        toggle.setAttribute("aria-expanded",String(open));
        (open ? note.querySelector("button") : toggle).focus({preventScroll:true});
    }
    toggle.onclick = () => showNote(note.hidden);
    note.querySelector("button").onclick = () => showNote(false);
    function escape(event) {
        if (event.key!=="Escape" || document.querySelector("dialog[open],.menus details[open]")) return;
        if (!note.hidden) showNote(false);
        else if (selected || spin || pedal || camera.zoom!==1) reset();
        else return;
        event.stopPropagation();
    }
    document.addEventListener("keydown", escape, true);
    const resize = new ResizeObserver(() => { model.resize(); paint(); });
    resize.observe(canvas);
    const theme = new MutationObserver(() => { model.palette(); paint(); });
    theme.observe(document.documentElement,{attributeFilter:["data-theme"]});
    preview();
    return () => {
        cancelAnimationFrame(frame);
        theme.disconnect();
        resize.disconnect();
        document.removeEventListener("keydown",escape,true);
    };
}
