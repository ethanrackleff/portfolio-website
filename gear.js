function mountGear(host) {
    host.previousElementSibling.insertAdjacentHTML("beforeend", "<h2>Hardware</h2>");
    const { markdown, source } = desktopData.gear;
    const sections = renderMarkdown(markdown, source);
    const devices = [...sections.querySelectorAll("h3")].map(heading => {
        const body = document.createDocumentFragment();
        while (heading.nextSibling && !heading.nextSibling.matches("h1,h2,h3")) body.append(heading.nextSibling);
        const name = body.firstElementChild?.textContent || heading.textContent;
        const model = /macbook/i.test(name) ? "mac" : /thinkpad/i.test(name) ? "yoga" :
            /light phone/i.test(name) ? "light" : /palma/i.test(name) ? "palma" : "paper";
        const label = model === "mac" ? "MacBook Pro" : model === "yoga" ? "ThinkPad Yoga" : name;
        return { title: heading.textContent, label, body, model };
    });

    host.innerHTML = `
        <div class="gear-room">
            <div class="gear-floor">
                <div class="gear-shelf"></div>
                <section class="gear-note" role="region" aria-labelledby="gear-title" hidden>
                    <div class="title-bar">
                        <button class="close" aria-label="Close gear note"></button>
                        <h2 class="window-title" id="gear-title"></h2>
                    </div>
                    <article class="reading" tabindex="0"></article>
                </section>
            </div>
            <div class="gear-controls">
                <button class="gear-spin"></button>
                <span>Drag to turn · Click to read</span>
                <div class="gear-step" hidden>
                    <button aria-label="Previous item">←</button>
                    <output></output>
                    <button aria-label="Next item">→</button>
                </div>
            </div>
        </div>`;
    const room = host.querySelector(".gear-room");
    const shelf = room.querySelector(".gear-shelf");
    const floor = room.querySelector(".gear-floor");
    const note = room.querySelector(".gear-note");
    const article = note.querySelector("article");
    const handle = note.querySelector(".title-bar");
    const close = note.querySelector("button");
    const spin = room.querySelector(".gear-spin");
    const step = room.querySelector(".gear-step");
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const hover = matchMedia("(hover: hover)");
    const width = 176, height = 144;
    const dither = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const depth = new Float32Array(width * height);
    const tones = new Uint8Array(width * height);
    let palette, playing, current, move, frame, then = 0;

    function texture(w, h, base, paint) {
        const data = new Uint8Array(w * h).fill(base);
        const rect = (x, y, dx, dy, value) => {
            for (let row = y; row < y + dy; row++) data.fill(value, row * w + x, row * w + x + dx);
        };
        paint(rect);
        return { data, w, h };
    }

    function modelFor(kind) {
        const faces = [];
        const mac = kind === "mac";
        const monitor = kind === "paper";
        function stamp(rect, text, x, y, shade, size = 1) {
            const glyphs = {
                "1": [2,6,2,2,7], "0": [7,5,5,5,7], ":": [0,2,0,2,0], "8": [7,5,7,5,7],
                B: [6,5,6,5,6], O: [7,5,5,5,7], X: [5,5,2,5,5], L: [4,4,4,4,7],
                I: [7,2,2,2,7], G: [7,4,5,5,7], H: [5,5,7,5,5], T: [7,2,2,2,2],
                D: [6,5,5,5,6], A: [2,5,7,5,5], S: [7,4,7,1,7], U: [5,5,5,5,7], N: [5,7,7,7,5],
            };
            for (const letter of text) {
                glyphs[letter].forEach((bits, i) => {
                    for (let j = 0; j < 3; j++) if (bits & (4 >> j)) rect(x + j * size, y + i * size, size, size, shade);
                });
                x += 4 * size;
            }
        }

        function handheld(light) {
            const [w, h, d, radius] = light ? [74, 110, 12, 2] : [58, 118, 6, 5];
            const skin = (base, paint) => texture(w, h, base, r => {
                paint(r);
                for (let i = 0; i < radius; i++) for (const y of [i, h - i - 1]) {
                    r(0, y, radius - i, 1, 255);
                    r(w - radius + i, y, radius - i, 1, 255);
                }
            });
            const front = skin(light ? 15 : 3, r => {
                if (light) {
                    r(2, 2, 70, 87, 16);
                    r(30, 4, 14, 1, 5);
                    r(60, 3, 3, 3, 8);
                    r(61, 4, 1, 1, 0);
                    for (let x = 0; x < 4; x++) r(7 + x * 2, 15 - x, 1, x + 1, 2);
                    r(57, 12, 8, 4, 3);
                    r(65, 13, 1, 2, 2);
                    r(62, 13, 2, 2, 16);
                    stamp(r, "10:08", 9, 39, 0, 3);
                    r(30, 80, 14, 1, 3);
                    r(0, 89, w, 1, 7);
                    for (let y = 93; y <= 106; y += 2) {
                        for (let x = 4 + (y % 4 === 1 ? 1 : 0); x < 71; x += 3) r(x, y, 1, 1, 4);
                    }
                } else {
                    r(3, 7, 52, 100, 14);
                    r(4, 8, 50, 98, 0);
                    r(23, 3, 12, 1, 10);
                    r(9, 13, 23, 2, 16);
                    r(9, 17, 40, 1, 12);
                    for (let x = 0; x < 40; x++) {
                        const y = Math.round(36 + 4 * Math.cos(x / 4) - 7 * Math.sin(x / 12));
                        r(x + 9, y, 1, 43 - y, x < 22 ? 7 : 12);
                    }
                    for (let line = 0; line < 12; line++) {
                        const y = 48 + line * 4;
                        r(9, y, 12 + line % 7, 1, 15);
                        if (line !== 5 && line !== 11) r(23 + line % 7, y, 26 - line % 7, 1, 13);
                    }
                    r(9, 101, 40, 1, 6);
                    r(9, 100, 14, 2, 16);
                    stamp(r, "BOOX", 21, 110, 13);
                }
            });
            const rear = skin(light ? 14 : 2, r => {
                if (light) {
                    r(0, 34, w, 1, 16);
                    r(0, 35, w, 1, 8);
                    for (const x of [4, 67]) for (const y of [38, 102]) {
                        r(x, y, 3, 3, 5);
                        r(x + 1, y, 1, 3, 16);
                    }
                    stamp(r, "LIGHT", 27, 68, 6);
                    r(32, 107, 10, 2, 16);
                } else {
                    for (let y = 6; y < h - 6; y += 3) r(5 + y * 11 % 48, y, 3, 1, 5);
                    stamp(r, "BOOX", 21, 96, 11);
                    r(8, 104, 42, 1, 6);
                    r(18, 107, 22, 1, 6);
                    r(3, 3, 17, 29, 6);
                }
                const cx = light ? 17 : 11, cy = light ? 17 : 12;
                const n = light ? 11 : 7;
                for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
                    const dist = Math.hypot(x, y);
                    if (dist <= n) r(cx + x, cy + y, 1, 1, dist > n - 1 ? 4 : dist > n - 3 ? 16 : dist > n - 4 ? 9 : 16);
                }
                r(cx - 3, cy - 3, 3, 2, 1);
                r(cx + 2, cy + 2, 1, 1, 5);
                r(light ? 34 : 9, light ? 15 : 23, 5, 5, 0);
            });
            const a = w / 2, z = d / 2, t = radius;
            faces.push([[-a,h,z],[a,h,z],[-a,0,z],front], [[a,h,-z],[-a,h,-z],[a,0,-z],rear]);
            const rim = [[-a+t,h],[a-t,h],[a,h-t],[a,t],[a-t,0],[-a+t,0],[-a,t],[-a,h-t]];
            rim.forEach(([x,y], i) => {
                const [u,v] = rim[(i + 1) % rim.length];
                faces.push([[x,y,-z],[u,v,-z],[x,y,z], [4,8,11,13,16,13,9,6][i]]);
            });
            if (light) {
                box(-a - 1, 67, 0, 3, 16, 9, 11, 4, 12);
                for (let y = 68; y < 83; y += 2) box(-a - 2, y, 0, 2, 1, 8, 6, 2, 4);
                box(18, h, 0, 17, 1.5, 7, 6, 9, 13);
                for (const y of [16, 56, 73, 89]) box(a + .5, y, 0, 2, 9, 6, 8, 3, 2);
            } else {
                box(-a - .5, 73, 0, 1.5, 10, 4, 3, 8, 12);
                for (const y of [60, 72, 92]) box(a + .5, y, 0, 1.5, 11, 4, 7, 0, 3);
            }
        }

        if (kind === "light" || kind === "palma") {
            handheld(kind === "light");
            return faces;
        }

        const panel = texture(116, 76, monitor ? 4 : 16, r => {
            if (mac) {
                r(3, 3, 110, 69, 1);
                r(51, 2, 14, 4, 16);
                r(6, 4, 12, 1, 14);
                r(97, 4, 12, 1, 14);
                r(3, 7, 110, 1, 10);
                for (let x = 3; x < 113; x++) {
                    const dy = x - 74, radius = Math.floor(Math.sqrt(100 - dy * dy));
                    if (radius) r(x, 27 - radius, 1, radius * 2, 16);
                    for (let i = 0; i < 3; i++) {
                        const y = Math.round(38 + 9 * i + 7 * Math.sin(x / 14 + i) + 4 * Math.cos(x / 6 + i) + Math.cos(x * 9));
                        r(x, y, 1, 72 - y, 6 + 5 * i);
                    }
                }
                r(27, 62, 62, 8, 1);
                for (let x = 29; x < 88; x += 6) r(x, 64, 4, 4, 14);
            } else if (!monitor) {
                r(5, 6, 106, 62, 0);
                r(5, 6, 106, 5, 12);
                r(7, 7, 17, 2, 0);
                r(101, 7, 7, 2, 0);
                r(58, 11, 1, 57, 15);
                for (let i = 0; i < 9; i++) {
                    r(11 + i % 3 * 3, 17 + i * 5, 17 + i * 7 % 18, 2, 15);
                    r(64 + i % 2 * 4, 17 + i * 5, 11 + i * 5 % 29, 2, 12);
                }
                r(11, 62, 5, 3, 16);
                r(56, 2, 3, 2, 0);
                r(96, 71, 13, 2, 0);
            } else {
                r(3, 3, 110, 66, 15);
                r(5, 5, 106, 62, 0);
                r(11, 10, 27, 4, 16);
                r(11, 17, 93, 1, 16);
                for (let i = 0; i < 10; i++) {
                    r(11, 22 + i * 4, 36 + i * 17 % 9, 1, 16);
                    if (i > 6) r(61, 22 + i * 4, 35 + i * 13 % 8, 1, 16);
                }
                for (let x = 0; x < 43; x++) {
                    const y = Math.round(28 + Math.min(Math.abs(x - 12), Math.abs(x - 30) - 5));
                    r(61 + x, y, 1, 45 - y, x < 29 ? 13 : 8);
                }
                stamp(r, "DASUNG", 46, 70, 14);
                for (let x = 91; x < 107; x += 5) r(x, 72, 3, 1, 16);
            }
        });
        const back = texture(116, 76, mac ? 3 : monitor ? 5 : 14, r => {
            if (mac) {
                ["      ##  ", "     ##   ", " ###  ### ", "##########", "########  ", "########  ", "######### ", " ######## ", "  ##  ##  "].forEach((line, y) => {
                    [...line].forEach((bit, x) => { if (bit === "#") r(48 + 2 * x, 28 + 2 * y, 2, 2, 16); });
                });
            } else if (monitor) {
                r(0, 0, 116, 30, 11);
                stamp(r, "DASUNG", 46, 12, 3);
                r(0, 29, 116, 2, 15);
                r(87, 63, 21, 7, 0);
                r(89, 65, 16, 1, 12);
            } else {
                r(5, 6, 8, 2, 0);
                r(8, 8, 2, 6, 0);
                for (let x = 14; x < 39; x += 3) r(x, 9, 2, 5, 0);
                r(18, 5, 2, 2, 0);
                r(91, 64, 19, 5, 0);
                r(93, 66, 14, 1, 15);
            }
        });

        function box(x, y, z, w, h, d, front, top, side, rear = front, tilt = 0) {
            const point = (a, b, c) => [x + a, y + b * Math.cos(tilt) + c * Math.sin(tilt), z + c * Math.cos(tilt) - b * Math.sin(tilt)];
            const l = -w / 2, a = w / 2, b = -d / 2, f = d / 2;
            const face = (p, q, s, map) => faces.push([point(...p), point(...q), point(...s), map]);
            face([l,h,f],[a,h,f],[l,0,f], front);
            face([a,h,b],[l,h,b],[a,0,b], rear);
            face([l,h,b],[a,h,b],[l,h,f], top);
            face([l,0,f],[a,0,f],[l,0,b], 13);
            face([a,h,f],[a,h,b],[a,0,f], side);
            face([l,h,b],[l,h,f],[l,0,b], side);
        }

        if (monitor) {
            const fold = texture(116, 60, 12, r => {
                for (const y of [2, 55]) for (let x = 3; x < 113; x += 4) r(x, y, 2, 1, 5);
                for (const y of [18, 40]) {
                    r(0, y, 116, 1, 16);
                    r(0, y + 1, 116, 1, 7);
                }
            });
            box(0, 0, -5, 116, 2, 60, 14, fold, 10);
            box(0, 2, -34, 114, 63, 2, fold, 7, 14, fold, -.54);
            box(0, 2, 21, 116, 87, 4, panel, 3, 9, back, .29);
            for (const y of [35, 46, 57, 68]) box(-58, y, 21 - y * .30, 2, 8, 3, 14, 2, 3, 14, .29);
            box(-62, 25, 14, 9, 6, 5, 9, 4, 14);
            for (let i = 0; i <= 29; i++) {
                const angle = i / 29 * Math.PI / 2;
                box(-66 - 12 * Math.sin(angle), 1 + 23 * Math.cos(angle), 14, 2, 2, 2, 16, 9, 15);
            }
            for (let i = 0; i <= 32; i++) {
                const angle = i / 32 * Math.PI / 2;
                box(-50 - 28 * Math.cos(angle), 1, 14 + 29 * Math.sin(angle), 2, 2, 2, 16, 9, 15);
            }
            box(-44, 1, 43, 13, 2, 2, 16, 8, 12);
            box(-33, 1, 43, 9, 3, 5, 12, 6, 15);
            box(-26, 1, 43, 5, 2, 4, 6, 1, 9);
        } else {
            const deck = texture(116, 77, mac ? 3 : 13, r => {
                r(13, 6, 90, 42, mac ? 6 : 16);
                for (let row = 0; row < 6; row++) {
                    for (let col = 0; col < 15; col++) {
                        const x = 14 + col * 6, y = 7 + row * 7;
                        if (!mac) r(x, y, 5, 6, 9);
                        r(x, y, 5, 5, 16);
                    }
                }
                r(37, 42, 36, 5, 16);
                r(37, 51, 42, 24, mac ? 12 : 5);
                r(38, 52, 40, 22, mac ? 2 : 14);
                if (mac) {
                    for (const x of [4, 105]) for (let y = 7; y < 48; y += 2) r(x, y, 7, 1, 9);
                } else {
                    r(56, 27, 5, 5, 0);
                    r(38, 55, 40, 1, 3);
                    r(94, 67, 15, 3, 0);
                }
            });
            const ports = texture(80, 6, mac ? 8 : 15, r => {
                for (const x of [6, 16, 26]) r(x, 2, 7, 2, mac ? 16 : 5);
            });
            const edge = texture(116, 5, mac ? 6 : 15, r => {
                r(43, 0, 30, 2, mac ? 13 : 10);
                if (!mac) r(105, 2, 4, 1, 0);
            });
            box(0, 0, 6, 116, mac ? 5 : 6, 77, edge, deck, ports);
            box(0, 4, -31, 116, 74, mac ? 3 : 5, panel, mac ? 0 : 8, mac ? 7 : 13, back, mac ? .28 : .16);
        }
        return faces;
    }

    function draw(device) {
        const { yaw, pitch, frameData, context, faces } = device;
        const c = Math.cos(yaw), s = Math.sin(yaw), a = Math.cos(pitch), b = Math.sin(pitch);
        const middle = { paper: 43, palma: 59, light: 55 }[device.model] || 33;
        const scale = Math.min(1, 1.16 - b * .48);
        const center = 71 + (1 - scale) * 31;
        function project([x, y, z]) {
            const t = x * s + z * c;
            return [88 + (x * c - z * s) * scale, center + (t * b - (y - middle) * a) * scale, (y - middle) * b + t * a];
        }
        depth.fill(-Infinity);
        tones.fill(0);
        for (const [origin, right, down, map] of faces) {
            const [x, y, z] = project(origin);
            const [u, v, w] = project(right);
            const [p, q, r] = project(down);
            const dx = u - x, dy = v - y, ex = p - x, ey = q - y;
            const area = dx * ey - dy * ex;
            if (area <= 0) continue;
            const x0 = Math.max(0, Math.ceil(Math.min(x, u, p, u + ex)));
            const y0 = Math.max(0, Math.ceil(Math.min(y, v, q, v + ey)));
            const x1 = Math.min(width, Math.ceil(Math.max(x, u, p, u + ex)));
            const y1 = Math.min(height, Math.ceil(Math.max(y, v, q, v + ey)));
            for (let j = y0; j < y1; j++) {
                for (let i = x0; i < x1; i++) {
                    const h = ((i - x) * ey - (j - y) * ex) / area;
                    const k = ((j - y) * dx - (i - x) * dy) / area;
                    if (h < 0 || h >= 1 || k < 0 || k >= 1) continue;
                    const distance = z + h * (w - z) + k * (r - z);
                    const index = j * width + i;
                    if (distance <= depth[index]) continue;
                    const tone = typeof map === "number" ? map : map.data[Math.floor(h * map.w) + Math.floor(k * map.h) * map.w];
                    if (tone === 255) continue;
                    depth[index] = distance;
                    tones[index] = tone + 1;
                }
            }
        }
        const pixels = device.pixels;
        const radius = { palma: 33, light: 41 }[device.model] || 63;
        const ground = center + 1 + middle * a * scale;
        for (let j = 0, n = 0; j < height; j++) {
            for (let i = 0; i < width; i++, n++) {
                const t = dither[(i & 3) + (j & 3) * 4];
                if (tones[n]) {
                    const level = tones[n] - 1;
                    pixels[n] = palette[Math.floor(level / 4) + (t < (level % 4) * 4 ? 1 : 0)];
                } else if (tones[n - 1] || tones[n + 1] || tones[n - width] || tones[n + width]) {
                    pixels[n] = palette[4];
                } else {
                    const d = ((i - 90) / radius) ** 2 + ((j - ground) / (8 + b * 30)) ** 2;
                    pixels[n] = d < 1 && t < 7 * (1 - d) ? palette[3] : 0;
                }
            }
        }
        context.putImageData(frameData, 0, 0);
    }

    function colors() {
        const style = getComputedStyle(host);
        const swatch = document.createElement("canvas").getContext("2d");
        for (let i = 0; i <= 4; i++) {
            swatch.fillStyle = `color-mix(in srgb, ${style.getPropertyValue("--ink")} ${25*i}%, ${style.getPropertyValue("--paper")})`;
            swatch.fillRect(i, 0, 1, 1);
        }
        palette = new Uint32Array(swatch.getImageData(0, 0, 5, 1).data.buffer);
        devices.forEach(draw);
    }

    function place(left, top) {
        note.style.left = Math.max(4, Math.min(left, floor.clientWidth - note.offsetWidth - 9)) + "px";
        note.style.top = Math.max(4, Math.min(top, floor.clientHeight - note.offsetHeight - 9)) + "px";
    }

    function choose(device) {
        const previous = current;
        const target = (device || previous).button;
        const from = target.getBoundingClientRect();
        current = device;
        room.classList.toggle("inspecting", !!device);
        for (const item of devices) {
            item.button.hidden = !!device && item !== device;
            item.button.setAttribute("aria-expanded", String(item === device));
        }
        step.hidden = note.hidden = !device;
        if (!media.matches && (!previous || !device)) {
            const to = target.getBoundingClientRect();
            const x = from.left - to.left, y = from.top - to.top;
            target.animate([
                { transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})`, transformOrigin: "top left" },
                { transform: "none", transformOrigin: "top left" },
            ], { duration: 235, easing: "ease-out" });
            if (device) note.animate([{ transform: "translateY(14px)" }, { transform: "none" }], 160);
        }
        if (!device) {
            previous.button.focus({ preventScroll: true });
            return;
        }
        note.style.left = note.style.top = "";
        note.querySelector("h2").textContent = device.title;
        article.replaceChildren(device.body.cloneNode(true));
        article.scrollTop = 0;
        step.querySelector("output").textContent = (devices.indexOf(device) + 1) + " / " + devices.length;
        if (!previous) close.focus({ preventScroll: true });
    }

    const resize = new ResizeObserver(() => {
        if (current && note.style.left) place(note.offsetLeft, note.offsetTop);
    });
    resize.observe(floor);
    close.onclick = () => choose();
    handle.onpointerdown = event => {
        if (event.target.closest("button") || event.button !== 0) return;
        move = [event.clientX - note.offsetLeft, event.clientY - note.offsetTop];
        handle.setPointerCapture(event.pointerId);
    };
    handle.onpointermove = event => {
        if (move && handle.hasPointerCapture(event.pointerId)) place(event.clientX - move[0], event.clientY - move[1]);
    };
    handle.onlostpointercapture = () => { move = null; };
    step.querySelectorAll("button").forEach((button, i) => {
        button.onclick = () => choose(devices[(devices.indexOf(current) + (i ? 1 : -1) + devices.length) % devices.length]);
    });
    const escape = event => {
        if (event.key !== "Escape" || !current || !room.offsetWidth || document.querySelector("dialog[open], .menus details[open]")) return;
        event.stopPropagation();
        choose();
    };
    document.addEventListener("keydown", escape, true);

    function turn(device, yaw, pitch) {
        device.yaw = yaw;
        device.pitch = Math.max(.04, Math.min(.67, pitch));
        device.hold = performance.now() + 2200;
        draw(device);
    }

    devices.forEach((device, i) => {
        const button = document.createElement("button");
        button.className = "gear-item";
        button.innerHTML = '<canvas aria-hidden="true"></canvas><strong></strong><span></span>';
        button.setAttribute("aria-expanded", "false");
        button.title = "Drag or use arrow keys to rotate. Click or press Enter to read.";
        button.querySelector("strong").textContent = device.label;
        button.querySelector("span").textContent = device.title;
        const canvas = button.querySelector("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        const frameData = context.createImageData(width, height);
        Object.assign(device, {
            button, context, frameData, pixels: new Uint32Array(frameData.data.buffer),
            faces: modelFor(device.model), yaw: [-.58,.52,.48,-.32,.37][i] ?? .3,
            pitch: { paper: .19, light: .15, palma: .14 }[device.model] || .41, hold: 0,
        });
        shelf.append(button);
        let drag, moved;
        button.onpointerdown = event => {
            if (!event.isPrimary || event.button !== 0) return;
            drag = { x: event.clientX, y: event.clientY, yaw: device.yaw, pitch: device.pitch };
            moved = false;
            button.setPointerCapture(event.pointerId);
        };
        button.onpointermove = event => {
            if (!drag || !button.hasPointerCapture(event.pointerId)) return;
            const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
            if (!moved && Math.hypot(dx, dy) < 4) return;
            moved = true;
            turn(device, drag.yaw - dx * .022, drag.pitch + dy * .01);
        };
        button.onlostpointercapture = () => { drag = null; };
        button.onclick = event => {
            if (event.detail && moved) return;
            choose(device === current ? undefined : device);
        };
        button.onkeydown = event => {
            const delta = { ArrowLeft: [1,0], ArrowRight: [-1,0], ArrowUp: [0,-1], ArrowDown: [0,1] }[event.key];
            if (!delta) return;
            event.preventDefault();
            turn(device, device.yaw + delta[0] * .25, device.pitch + delta[1] * .09);
        };
    });

    function animate(now) {
        if (now - then >= 50) {
            const elapsed = Math.min(100, now - then);
            then = now;
            if (room.offsetWidth) devices.forEach((device, i) => {
                if (device.button.hidden || device.hold > now || device.button.matches(hover.matches ? ":hover,:active,:focus-visible" : ":active,:focus-visible")) return;
                device.yaw += elapsed * (i % 2 ? -1 : 1) * (.00021 + .000025 * i);
                draw(device);
            });
        }
        frame = requestAnimationFrame(animate);
    }

    function setMotion(enabled) {
        playing = enabled;
        spin.textContent = playing ? "Pause spin" : "Start spin";
        spin.classList.toggle("running", playing);
        cancelAnimationFrame(frame);
        if (playing) frame = requestAnimationFrame(animate);
    }

    const theme = new MutationObserver(colors);
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    colors();
    const motion = () => setMotion(location.protocol === "file:" || !media.matches);
    motion();
    media.addEventListener("change", motion);
    spin.onclick = () => setMotion(!playing);
    return () => {
        cancelAnimationFrame(frame);
        theme.disconnect();
        resize.disconnect();
        media.removeEventListener("change", motion);
        document.removeEventListener("keydown", escape, true);
    };
}
