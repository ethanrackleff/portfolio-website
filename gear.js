const gearModels = {
    mac: { yaw: -.58, pitch: .41, middle: 33, radius: 63 },
    yoga: { yaw: .52, pitch: .41, middle: 33, radius: 63 },
    paper: { yaw: .48, pitch: .19, middle: 43, radius: 63 },
    light: { yaw: -.32, pitch: .15, middle: 55, radius: 41 },
    palma: { yaw: .37, pitch: .14, middle: 59, radius: 33 },
    tablet: { yaw: -.38, pitch: .15, middle: 60, radius: 49 },
    game: { yaw: .41, pitch: .23, middle: 59, radius: 38 },
    bulb: { yaw: -.35, pitch: .12, middle: 62, radius: 25 },
};

function validateGear(items) {
    if (!Array.isArray(items)) throw new Error("Expected a Gear list");
    const keys = new Set();
    for (const { key, title, model } of items) {
        if (typeof key !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(key) || keys.has(key)) {
            throw new Error(`Invalid or duplicate Gear key: ${key}`);
        }
        if (typeof title !== "string" || !title.trim()) throw new Error(`Missing Gear title for ${key}`);
        if (typeof model !== "string" || !Object.hasOwn(gearModels, model)) {
            throw new Error(`Unknown Gear model for ${key}: ${model}. Use $render-gear to add it.`);
        }
        keys.add(key);
    }
}

if (typeof module !== "undefined") module.exports = validateGear;

function mountGear(host) {
    const bar = host.previousElementSibling;
    bar.hidden = true;
    bar.innerHTML = `
        <a class="back" href="#gear">← Hardware</a>
        <div class="gear-step">
            <button aria-label="Previous item">←</button>
            <output></output>
            <button aria-label="Next item">→</button>
        </div>`;
    const back = bar.querySelector(".back");
    const step = bar.querySelector(".gear-step");
    const { markdown, source, items } = desktopData.gear;
    validateGear(items);
    const sections = renderMarkdown(markdown, source);
    const headings = [...sections.children].filter(element => element.matches("h3"));
    if (headings.length !== items.length) throw new Error("Gear notes and models must match");
    const devices = headings.map((heading, index) => {
        const body = document.createDocumentFragment();
        while (heading.nextSibling && !heading.nextSibling.matches("h1,h2,h3")) body.append(heading.nextSibling);
        const { key, title, model } = items[index];
        return { key, title: heading.textContent, label: title, body, model };
    });

    host.innerHTML = `
        <div class="gear-room">
            <div class="gear-floor">
                <div class="gear-shelf"></div>
                <section class="gear-note" role="region" aria-labelledby="gear-title" hidden>
                    <h2 id="gear-title"></h2>
                    <article class="reading" tabindex="0"></article>
                </section>
            </div>
            <button class="gear-spin">Spin</button>
        </div>`;
    const room = host.querySelector(".gear-room");
    const spin = room.querySelector(".gear-spin");
    const shelf = room.querySelector(".gear-shelf");
    const floor = room.querySelector(".gear-floor");
    const note = room.querySelector(".gear-note");
    const article = note.querySelector("article");
    const handle = note.querySelector("#gear-title");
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
                R: [6,5,6,5,5], M: [5,7,7,5,5], E: [7,4,7,4,7], Y: [5,5,2,2,2],
                D: [6,5,5,5,6], A: [2,5,7,5,5], S: [7,4,7,1,7], U: [5,5,5,5,7], N: [5,7,7,7,5],
            };
            for (const letter of text) {
                glyphs[letter].forEach((bits, i) => {
                    for (let j = 0; j < 3; j++) if (bits & (4 >> j)) rect(x + j * size, y + i * size, size, size, shade);
                });
                x += 4 * size;
            }
        }

        function chassis(w, h, d, radius, front, rear, baseRadius = radius) {
            const a = w / 2, z = d / 2;
            for (const map of [front, rear]) {
                for (const [end, r] of [[0, radius], [h - 1, baseRadius]]) {
                    for (let i = 0; i < r; i++) {
                        const cut = r - Math.round(Math.sqrt(r * r - (r - i) ** 2));
                        const row = (end ? end - i : i) * w;
                        map.data.fill(255, row, row + cut);
                        map.data.fill(255, row + w - cut, row + w);
                    }
                }
            }
            faces.push([[-a,h,z],[a,h,z],[-a,0,z],front], [[a,h,-z],[-a,h,-z],[a,0,-z],rear]);
            const rim = [];
            for (const [cx, cy, r, start] of [[a-radius,h-radius,radius,0],[a-baseRadius,baseRadius,baseRadius,1],
                [-a+baseRadius,baseRadius,baseRadius,2],[-a+radius,h-radius,radius,3]]) {
                for (let k = 0; k <= 4; k++) {
                    const angle = (start + k / 4) * Math.PI / 2;
                    rim.push([cx + r * Math.sin(angle), cy + r * Math.cos(angle)]);
                }
            }
            rim.forEach(([x,y], i) => {
                const [u,v] = rim[(i + 1) % rim.length];
                faces.push([[x,y,-z],[u,v,-z],[x,y,z], Math.round(10 - 6 * (u - x) / Math.hypot(u - x,v - y))]);
            });
        }

        function handheld(light) {
            const [w, h, d, radius] = light ? [74, 110, 12, 2] : [58, 118, 6, 5];
            const front = texture(w, h, light ? 15 : 3, r => {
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
            const rear = texture(w, h, light ? 14 : 2, r => {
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
            chassis(w, h, d, radius, front, rear);
            const a = w / 2;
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

        function tablet() {
            const sheet = texture(86, 120, 2, r => {
                r(4, 4, 78, 108, 8);
                r(5, 5, 76, 106, 0);
                r(1, 1, 1, 117, 9);
                r(7, 8, 6, 38, 15);
                for (let y = 10; y < 45; y += 6) r(9, y, 2, 2, 0);
                r(18, 12, 32, 3, 15);
                r(18, 18, 19, 1, 8);
                for (let i = 0; i < 58; i++) {
                    const y = 27 + Math.min(Math.abs(i - 33), 8 + Math.abs(i - 13), 13 + Math.abs(i - 50));
                    r(18 + i, y, 1, 2, 14);
                    if (i % 2 && i < 34) r(18 + i, y + 2, 1, 52 - y, 6);
                }
                for (let y = 0; y < 7; y++) r(18, 61 + y * 6, 56, 1, 4);
                for (let i = 0; i < 5; i++) {
                    r(18, 57 + i * 6, 4, 4, 15);
                    r(19, 58 + i * 6, 2, 2, i < 2 ? 15 : 0);
                    r(25, 58 + i * 6, 19 + (i * 7) % 21, 2, 11);
                }
                r(37, 115, 12, 1, 9);
            });
            const back = texture(86, 120, 4, r => {
                r(83, 0, 2, 120, 11);
                for (const x of [4, 77]) for (const y of [4, 114]) r(x, y, 4, 2, 7);
                stamp(r, "RM", 39, 56, 11);
            });
            box(-2, 0, 0, 86, 120, 3, sheet, 2, 8, back);
            box(-34, 120, 0, 11, 1, 2, 15, 5, 4);
            box(43.5, 26, 0, 4.8, 65, 4.8, 14, 10, 11);
            box(43.5, 84, 0, 5, 1, 5, 5, 4, 5);
            box(43.5, 23, 0, 3, 3, 3, 12, 7, 9);
            box(43.5, 19, 0, 1, 4, 1, 16, 9, 13);
        }

        function gameBoy() {
            const front = texture(68, 118, 6, r => {
                r(3, 4, 62, 55, 16);
                r(6, 58, 56, 2, 16);
                r(12, 9, 44, 40, 10);
                r(14, 11, 40, 36, 1);
                r(6, 17, 3, 3, 0);
                r(5, 22, 6, 1, 4);
                stamp(r, "GAME", 16, 52, 0);
                stamp(r, "BOY", 33, 52, 0);
                for (let i = 0; i < 5; i++) r(46 + 2 * i, 53 + i % 2, 1, 4, 2 * i);
                for (let x = 0; x < 40; x++) {
                    const y = Math.min(21 + Math.abs(x - 26), 27 + Math.abs(x - 8));
                    r(14 + x, y, 1, 47 - y, 7);
                    const peak = Math.min(x % 13, 12 - x % 13);
                    r(14 + x, 44 - peak, 1, 3 + peak, 13);
                    if (Math.abs(x - 10) < 5) {
                        const h = Math.floor(Math.sqrt(20 - (x - 10) ** 2));
                        r(14 + x, 20 - h, 1, h * 2, 14);
                    }
                }
                r(14, 47, 40, 2, 10);
                r(14, 49, 40, 2, 16);
                r(24, 64, 20, 4, 11);
                r(25, 65, 18, 2, 6);
                for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
                    if (i + j < 2 || i + j > 8) continue;
                    r(47 + i * 3, 100 + j * 2 - i, 1, 1, 16);
                }
                for (const x of [23, 36]) r(x, 105, 9, 1, 11);
                stamp(r, "A", 61, 82, 15);
                stamp(r, "B", 47, 89, 15);
            });
            const back = texture(68, 118, 7, r => {
                for (const x of [4,61]) for (const y of [7,57,105]) r(x, y, 3, 3, 14);
                r(8, 0, 52, 43, 15);
                r(9, 1, 50, 40, 10);
                r(11, 46, 46, 13, 14);
                for (const y of [48,51,54]) r(15, y, 35, 1, 4);
            });
            const battery = texture(50, 37, 8, r => {
                r(15, 0, 20, 6, 14);
                r(17, 0, 16, 4, 6);
                for (const y of [25,28,31]) r(8, y, 34, 1, 12);
            });
            chassis(68, 118, 16, 4, front, back, 12);
            box(0, 13, -10, 50, 37, 6, 8, 5, 11, battery);
            box(0, 77, -9, 48, 39, 5, 10, 4, 15);
            box(0, 98, -12, 41, 13, 1, 14, 8, 10);
            box(-18, 30, 10, 23, 7, 4, 16, 9, 13);
            box(-18, 22, 10, 7, 23, 4, 16, 9, 13);
            box(-18, 28, 12, 4, 4, 1, 11, 7, 15);
            for (const [x,y] of [[12,35],[23,41]]) {
                for (let dy = -5; dy <= 5; dy++) {
                    const w = 2 * Math.sqrt(30 - dy * dy);
                    box(x, y + dy, 10, w, 1, 4, dy === 4 ? 7 : 16, 9, 11);
                }
            }
            for (const x of [-7,6]) box(x, 16, 9, 8, 3, 2, 14, 8, 9);
            box(34, 86, -1, 2, 10, 6, 9, 6, 14);
            box(-34, 69, 0, 2, 13, 6, 9, 6, 14);
        }

        function bulb() {
            const rings = [[0,5],[3,7],[6,13],[8,15],[10,13],[12,15],[14,13],[16,15],
                [18,13],[20,15],[22,13],[24,15],[26,17],[30,21],[35,24],[41,26],
                [46,27],[101,27],[107,26],[113,23],[118,19],[122,13],[124,7],[125,0]];
            const sides = 32;
            const point = (angle, y, r) => [Math.sin(angle) * r, y, Math.cos(angle) * r];
            for (let i = 1; i < rings.length; i++) {
                const [bottom, r0] = rings[i - 1], [top, r1] = rings[i];
                for (let j = 0; j < sides; j++) {
                    const a = j * 2 * Math.PI / sides, b = (j + 1) * 2 * Math.PI / sides;
                    const silver = Math.round(4 + 5 * (1 + Math.sin(a * 3)));
                    const shade = top <= 6 ? 15 : top <= 24 ? (r1 > r0 ? silver : 16) : -1;
                    const ul = point(a,top,r1), ur = point(b,top,r1), ll = point(a,bottom,r0), lr = point(b,bottom,r0);
                    const surface = shade < 0 ? { angle: (a + b) / 2 } : shade;
                    faces.push([ul,ur,ll,surface,true], [lr,ll,ur,surface,true]);
                }
            }
            box(0, 24, 0, 10, 14, 10, 6, 9, 9);
            box(0, 38, 0, 3, 70, 3, 6, 6, 10);
            function wire(start, end, thickness, tone) {
                for (let axis = 0; axis < 3; axis++) {
                    const a = start.slice(), b = end.slice();
                    a[axis] += thickness;
                    b[axis] += thickness;
                    faces.push([start,a,end,tone], [a,start,b,tone]);
                }
            }
            for (const phase of [0, Math.PI]) {
                let last = [0,38,0];
                for (let i = 0; i <= 56; i++) {
                    const radius = Math.min(14, 8 + i, 56 - i);
                    const coil = point(phase + i * Math.PI / 12, 53 + i, radius);
                    wire(last, coil, i ? 1.65 : 1, i ? 16 : 9);
                    last = coil;
                }
            }

            const daylight = [
                ".##..##.......", "####.###..#...", "####.####.##..", ".##..####.###.",
                ".....####.###.", "#########.####", ".########.####", ".#######..####",
                "..#####...####", "..........###.", ".############.", "..##########..",
                "...########...", ".....####.....",
            ];
            const shell = (x, y, radius) => [x, y, Math.sqrt(radius * radius - x * x)];
            for (let x = -7; x < 7; x++) {
                const strip = texture(1, 14, 255, r => daylight.forEach((row, y) => {
                    if (row[x + 7] === "#") r(0, y, 1, 1, 16);
                }));
                faces.push([shell(x,44,27), shell(x+1,44,27), shell(x,30,21), strip]);
            }
        }

        if (kind === "tablet") tablet();
        else if (kind === "game") gameBoy();
        else if (kind === "bulb") bulb();
        else if (kind === "light" || kind === "palma") handheld(kind === "light");
        if (faces.length) return faces;
        if (!mac && !monitor && kind !== "yoga") throw new Error(`Missing Gear geometry: ${kind}`);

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
        const { middle, radius } = gearModels[device.model];
        const scale = Math.min(1, 1.16 - b * .48);
        const center = 71 + (1 - scale) * 31;
        function project([x, y, z]) {
            const t = x * s + z * c;
            return [88 + (x * c - z * s) * scale, center + (t * b - (y - middle) * a) * scale, (y - middle) * b + t * a];
        }
        depth.fill(-Infinity);
        tones.fill(0);
        for (const [origin, right, down, map, triangle] of faces) {
            const [x, y, z] = project(origin);
            const [u, v, w] = project(right);
            const [p, q, r] = project(down);
            const dx = u - x, dy = v - y, ex = p - x, ey = q - y;
            const area = dx * ey - dy * ex;
            if (area <= 0) continue;
            const glass = map.angle !== undefined;
            const longitude = glass && Math.sin(map.angle - yaw);
            const reflection = !glass ? 0 : Math.abs(longitude) > .94 ? 10 :
                longitude < -.65 && longitude > -.84 ? 0 : 2 + Math.round(4 * longitude ** 2);
            const x0 = Math.max(0, Math.ceil(Math.min(x, u, p, u + ex)));
            const y0 = Math.max(0, Math.ceil(Math.min(y, v, q, v + ey)));
            const x1 = Math.min(width, Math.ceil(Math.max(x, u, p, u + ex)));
            const y1 = Math.min(height, Math.ceil(Math.max(y, v, q, v + ey)));
            for (let j = y0; j < y1; j++) {
                for (let i = x0; i < x1; i++) {
                    const h = ((i - x) * ey - (j - y) * ex) / area;
                    const k = ((j - y) * dx - (i - x) * dy) / area;
                    if (h < 0 || h >= 1 || k < 0 || k >= 1 || (triangle && h + k > 1)) continue;
                    const index = j * width + i;
                    if (glass) {
                        tones[index] = reflection + 1;
                        continue;
                    }
                    const distance = z + h * (w - z) + k * (r - z);
                    if (distance <= depth[index]) continue;
                    const tone = typeof map === "number" ? map : map.data[Math.floor(h * map.w) + Math.floor(k * map.h) * map.w];
                    if (tone === 255) continue;
                    depth[index] = distance;
                    tones[index] = tone + 1;
                }
            }
        }
        const pixels = device.pixels;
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

    let shelfPosition = 0;
    function choose(device) {
        const previous = current;
        const target = (device || previous).button;
        const from = target.getBoundingClientRect();
        if (!previous) shelfPosition = shelf.scrollTop;
        current = device;
        room.classList.toggle("inspecting", !!device);
        for (const item of devices) {
            item.button.hidden = !!device && item !== device;
            item.button.setAttribute("aria-expanded", String(item === device));
        }
        bar.hidden = note.hidden = !device;
        if (device) shelf.scrollTop = 0;
        else {
            const bottom = target.offsetTop + target.offsetHeight;
            shelf.scrollTop = Math.max(bottom - shelf.clientHeight, Math.min(shelfPosition, target.offsetTop));
        }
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
        if (device.model === "bulb") turn(device, -.48, .1);
        handle.textContent = device.title;
        article.replaceChildren(device.body.cloneNode(true));
        article.scrollTop = 0;
        step.querySelector("output").textContent = (devices.indexOf(device) + 1) + " / " + devices.length;
        if (!previous) back.focus({ preventScroll: true });
    }

    const resize = new ResizeObserver(() => {
        if (current && note.style.left) place(note.offsetLeft, note.offsetTop);
    });
    resize.observe(floor);
    back.onclick = event => {
        event.preventDefault();
        choose();
    };
    handle.onpointerdown = event => {
        if (!event.isPrimary || event.button !== 0) return;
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

    devices.forEach(device => {
        const button = document.createElement("button");
        button.className = "gear-item";
        button.dataset.key = device.key;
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
        const { yaw, pitch } = gearModels[device.model];
        Object.assign(device, {
            button, context, frameData, pixels: new Uint32Array(frameData.data.buffer),
            faces: modelFor(device.model), yaw, pitch, hold: 0,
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
        spin.setAttribute("aria-pressed", String(playing));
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
