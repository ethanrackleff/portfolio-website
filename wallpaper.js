(() => {
    const scene = document.querySelector(".wallpaper");
    const canvas = scene.querySelector("canvas");
    const pen = canvas.getContext("2d");
    const { width, height } = canvas;
    const flock = [[0, 0, 7], [-23, -11, 6], [-47, 9, 5]];
    const flightPaths = {
        hamilton: [675, 126, 64], japan: [675, 213, 51], sausalito: [731, 151, 61], edinburgh: [685, 154, 63],
    };
    const stars = [[622, 155], [754, 113], [706, 48], [833, 82], [531, 55], [399, 122]];
    const cityWindows = [
        [310,392], [326,386], [340,396], [352,379], [361,389], [379,382], [392,401],
        [451,318], [456,332], [466,272], [479,265], [486,280], [482,322], [500,326],
        [511,241], [524,238], [535,231], [520,251], [508,264], [529,266], [512,279],
        [536,287], [550,294], [569,283], [582,292], [596,281], [604,271], [608,293],
        [626,196], [638,201], [650,196], [658,206], [630,211], [642,216], [650,226],
        [626,231], [638,226], [634,241], [654,236], [646,246], [626,256], [658,256],
        [638,261], [650,266], [630,271], [642,276], [654,281], [626,286], [638,291],
        [671,260], [679,271], [686,252], [695,268], [710,293], [681,309], [702,317],
        [729,235], [739,242], [750,232], [757,237], [726,276], [738,266], [751,261],
        [733,286], [757,279], [770,295], [731,311], [765,306], [786,275], [778,254],
        [811,232], [816,257], [808,286], [819,303], [840,220], [848,237], [841,266],
        [847,283], [837,300], [867,276], [870,305], [711,389], [720,375], [741,393],
        [747,379], [767,373], [779,383], [496,384], [528,395], [585,392], [644,386],
    ];
    const bridgeLights = [
        [445, 266], [481, 287], [517, 300], [553, 307], [589, 309],
        [625, 304], [661, 294], [697, 278], [733, 257], [769, 232],
    ];
    const waterlines = {
        hamilton: new Path2D("M108 431H880V477L845 497 724 550H568L382 508 280 477 110 459Z"),
        japan: new Path2D("M0 371L251 354H880V492L801 499 792 550H437L212 490 0 451Z"),
        newYork: new Path2D("M0 420H880V550H0Z"),
        austin: new Path2D("M0 414H840L681 550H0Z"),
        blairstown: new Path2D("M152 454L322 411 456 391 696 409 797 452 766 486 719 479 705 550H331L164 477Z"),
        sausalito: new Path2D("M0 331H434V343H482V316H691V354H765L788 363 687 416 611 446 542 448 505 484 300 468 0 512Z "
            + "M303 411h28v40h-28Z M570 369h39v59h-39Z M630 329h20v32h-20Z"),
    };
    const boat = new Image();
    let theme, ink, paper, start, frame;
    let lastPaint = 0;
    let clicks = [];
    let trail = [];
    let previous;
    let sequence = 0;

    function pixel(x, y, w = 1, h = 1) {
        pen.fillRect(Math.round(x), Math.round(y), w, h);
    }

    function sparkle(x, y, r) {
        pixel(x - r, y, 2 * r + 1);
        pixel(x, y - r, 1, 2 * r + 1);
    }

    function flightHeight(x) {
        const [tower, spread, clearance] = flightPaths[theme];
        const approach = Math.min(1, Math.abs(x - tower) / spread);
        return clearance + (120 - clearance) * Math.sin(approach * Math.PI / 2) ** 2;
    }

    function birds(x, y, t, spread = 1, count = flock.length) {
        pen.fillStyle = ink;
        for (let i = 0; i < count; i++) {
            const [dx, dy, span] = flock[i];
            const beat = t * (5.8 + i / 4) + i;
            const wing = Math.sin(beat * .45) < -.55 ? 3 : 1 + Math.sin(beat) * 3;
            const lift = wing < 0 ? Math.min(-1.3, wing) : Math.max(1.3, wing);
            const cx = Math.round(x + dx * spread);
            const cy = Math.round(Math.min(y, flightHeight(cx)) + dy * spread * .8 + Math.sin(beat / 3) * 3);
            for (let j = 0; j <= span; j++) {
                const rise = lift * Math.sin(j / span * Math.PI / 2);
                pixel(cx - j, cy - rise, 1, span > 5 ? 2 : 1);
                pixel(cx + j, cy - rise, 1, span > 5 ? 2 : 1);
            }
        }
    }

    function ripple(x, y, age) {
        if (age >= 2.25) return;
        pen.save();
        pen.clip(waterlines[theme], "evenodd");
        for (const delay of [0, .6]) {
            const t = (age - delay) / 1.65;
            if (t < 0 || t >= 1) continue;
            const radius = 3 + Math.round(37 * Math.sqrt(t));
            for (let i = -radius; i <= radius; i++) {
                if (t > .65 && (i + radius) % 9 < (t - .65) * 25) continue;
                const dy = Math.sqrt(radius ** 2 - i ** 2) / 5;
                pixel(x + i, y - dy);
                pixel(x + i, y + dy);
            }
        }
        pen.restore();
    }

    function water(t, left, top, span, depth) {
        pen.save();
        pen.clip(waterlines[theme], "evenodd");
        for (let i = 0; i < 18; i++) {
            const x = left + i * 137 % span + Math.sin(t + i) * 8;
            const y = top + i * 89 % depth;
            const length = Math.round(6 + 6 * Math.sin(t * 1.4 + i));
            if (length) pixel(x, y, length);
        }
        pen.restore();
    }

    function lake(t) {
        const japan = theme === "japan";
        const x = (t * 26 + (japan ? 655 : 562)) % 987 - 56;
        birds(x, (japan ? 87 : 103) + Math.sin(t * .32) * 11, t, 1, japan ? 2 : 3);
        water(t, 376, 440, 370, 54);
        const cycle = Math.floor(t / 7);
        ripple(510 + 78 * Math.sin(cycle * 2), 468 + cycle % 3 * 10, t % 7);
    }

    function winter(t) {
        pen.fillStyle = paper;
        for (let i = 0; i < 44; i++) {
            const h = (t * 13 + i * 31) % 78;
            const wind = h * .42 + Math.sin(h / 10 - t) * 4;
            const spread = Math.sin(i * 81) * (3 + h * .12);
            if (i % 6 >= h / 16) pixel(561 - wind + spread, 310 - h, 2, 2);
        }
        for (let i = 0; i < 76; i++) {
            const layer = i % 4;
            const x = (i * 137 + t * (4 + layer) + 8 * Math.sin(t + i) + width) % width;
            const y = (i * 93 + t * (12 + layer * 6)) % height;
            if (layer === 3) {
                pen.fillStyle = ink;
                sparkle(x, y, 1);
                pen.fillStyle = paper;
                pixel(x, y);
            } else pixel(x, y, 1 + layer % 2, 1 + layer % 2);
        }
    }

    function meteor(x, y, age) {
        if (age >= 1.55) return;
        const speed = age * 113;
        for (let i = 0; i <= Math.min(51, speed); i++) {
            if (age > 1.1 + i / 115 || (i > 22 && i % 3)) continue;
            pixel(x - speed + i, y + (speed - i) * .55);
        }
        if (age < 1.1) sparkle(x - speed, y + speed * .55, 2);
    }

    function night(t) {
        stars.forEach(([x, y], i) => {
            const size = Math.round(2.5 + Math.sin(t * 1.6 + i * 1.5) * 2);
            pen.fillStyle = paper;
            sparkle(x, y, 4);
            pen.fillStyle = ink;
            sparkle(x, y, size);
        });
        meteor(500 + Math.cos(Math.floor(t / 11) * 3) * 140, 38, t % 11);
        water(t, 351, 420, 375, 70);
    }

    function city(t) {
        cityWindows.forEach(([x, y], i) => {
            const light = Math.sin(t * (1.3 + i % 7 * .17) + i * 2.39);
            if (light < .25) return;
            pen.globalAlpha = (light - .25) / .75;
            pen.fillStyle = paper;
            pixel(x - 1, y - 1, 4, 5);
            pen.fillStyle = ink;
            pixel(x, y, 2, 3);
            if (light > .81 && i % 3 === 0) pixel(x + 4, y, 2, 3);
            if (light > .95 && i % 7 === 0) sparkle(x, y + 1, 3);
        });
        bridgeLights.forEach(([x, y], i) => {
            const light = Math.sin(t * 2.1 - i * 2.45);
            pen.globalAlpha = .65 + light * .35;
            pen.fillStyle = paper;
            pixel(x - 2, y - 2, 5, 5);
            pen.fillStyle = ink;
            sparkle(x, y, light > .9 ? 4 : light > .55 ? 2 : 1);
        });
        for (const x of [224, 642, 745]) {
            for (let i = 0; i < 12; i++) {
                const glint = Math.sin(t * 2.4 + i * 4 + x);
                if (glint <= 0) continue;
                const offset = Math.sin(i * 14 + x + t * .55) * (4 + i * 1.45);
                pen.globalAlpha = glint * .85;
                pixel(x + offset - 4, 423 + i * 7, 3 + Math.round(glint * 8));
            }
        }
        pen.globalAlpha = 1;
        const beacon = Math.round((1 + Math.cos(t * 2.5)) * 2);
        if (beacon) sparkle(642, 84, beacon);
        water(t, 273, 430, 500, 74);
    }

    function austin(t) {
        water(t, 260, 435, 544, 70);
        pen.fillStyle = paper;
        for (let i = 0; i < 5; i++) {
            const age = (t + 7.8) % 19 - i * .51;
            if (age < 0 || age > 15) continue;
            const x = 673 + 24 * Math.sin(age * .58) + 7 * i;
            const y = 374 - age * 24 + Math.cos(i * 4 + age) * 7;
            if (Math.hypot(x - 684, y - 207) > 67 && y < 156) continue;
            const lift = Math.round(Math.sin(age * 10) * 3) || 1;
            pixel(x, y, 2, 2);
            for (const side of [-1, 1]) {
                for (let j = 1; j <= 5; j++) pixel(x + side * j, y - lift * j / 5, 1, j < 4 ? 2 : 1);
            }
        }
    }

    function bay(t) {
        water(t, 332, 352, 318, 69);
        const x = (t * 22 + 656) % 987 - 56;
        birds(x, 122 + Math.sin(t * .37) * 13, t, 1, 2);
    }

    function edinburgh(t) {
        const x = (t * 19 + 468) % 987 - 56;
        birds(x, 112 + Math.sin(t * .23) * 15, t, .9, 2);
    }

    const animations = {
        hamilton: lake, japan: lake, newYork: city, austin, blairstown: night,
        sausalito: bay, edinburgh, stowe: winter,
    };

    function respond({ x, y, flight, time }, t) {
        const age = Math.max(0, t - time);
        pen.fillStyle = ink;
        if (overWater(x, y)) return ripple(x, y, age);
        if (theme === "newYork") {
            if (age < .85) sparkle(x, y, Math.round(6 - age * 7));
            for (const [wx, wy] of cityWindows) {
                const distance = Math.hypot(wx - x, wy - y);
                const pulse = 1 - Math.abs(age * 2.5 - distance / 32);
                if (pulse <= 0 || distance > 168) continue;
                pen.globalAlpha = pulse;
                sparkle(wx, wy, 2);
            }
            pen.globalAlpha = 1;
        } else if (theme === "blairstown") meteor(Math.min(x, 646), Math.min(y, 94), age);
        else if (theme === "stowe" || theme === "austin") {
            pen.fillStyle = theme === "stowe" ? paper : ink;
            for (let i = 0; i < 18; i++) {
                const radius = (i % 13 + 6) * Math.sqrt(age) * 3;
                sparkle(x + Math.sin(i * 5) * radius + age * 21, y + Math.cos(i * 5) * radius + age ** 2 * 16, age < 1.8 ? 1 : 0);
            }
        } else if (flight) birds(x + age * 31, y - age * 18, age * .8, Math.min(age, 1));
    }

    function overWater(x, y) {
        const area = waterlines[theme];
        return area && pen.isPointInPath(area, x, y, "evenodd");
    }

    function trace({ x, y, time, id }, t) {
        const age = Math.max(0, t - time);
        const size = Math.ceil((1 - age) * 3);
        pen.fillStyle = ink;
        if (theme === "japan") {
            const radius = Math.min(size - 1, Math.floor((id - trail[0].id) / 12));
            pixel(x - radius, y - radius, 2 * radius + 1, 2 * radius + 1);
            if (radius) pixel(x - radius - 1, y + 1, 2, radius);
        } else if (theme === "newYork" && !overWater(x, y)) {
            if (id % 4 === 0) sparkle(x, y, size);
            else pixel(x, y, size, size);
        } else if (theme === "blairstown" || theme === "stowe") {
            const snow = theme === "stowe";
            const radius = snow ? size : id % 3 ? size - 1 : size + 2;
            x += snow ? Math.sin(id + age * 4) * 4 : 0;
            y += age * (snow ? 24 : 6);
            pen.fillStyle = snow ? ink : paper;
            pixel(x - radius - 1, y - 1, 2 * radius + 3, 3);
            pixel(x - 1, y - radius - 1, 3, 2 * radius + 3);
            pen.fillStyle = snow ? paper : ink;
            sparkle(x, y, radius);
            if (snow && size === 3) {
                pixel(x - 2, y - 2);
                pixel(x - 2, y + 2);
                pixel(x + 2, y - 2);
                pixel(x + 2, y + 2);
            }
        } else if (theme === "edinburgh") {
            pixel(x - size, y + age * 11, size, size * 2);
            pixel(x - size - 1, y + age * 11 + size, 1, size);
        } else if (theme === "sausalito" && !overWater(x, y)) {
            x += age * 12;
            y -= age * 4;
            pixel(x - size, y, size * 3);
            if (size > 1) pixel(x + 1, y + 2, size + 1);
        } else if (theme === "austin") {
            x += age * 27;
            y += Math.sin(age * 6 + id) * 4;
            pen.fillStyle = paper;
            pixel(x, y - 1, size * 4 + 2, 3);
            pen.fillStyle = ink;
            pixel(x + 1, y, size * 4);
            pixel(x - 4, y, 2);
        } else if (overWater(x, y)) {
            if (id % 2) return;
            pen.save();
            pen.clip(waterlines[theme], "evenodd");
            const r = Math.round(4 + age * 18);
            for (let i = -r; i <= r; i++) {
                if (size === 1 && i % 3) continue;
                const dy = Math.round(Math.sqrt(r * r - i * i) / 4);
                pen.fillStyle = paper;
                pixel(x + i, y - dy - 1, 1, dy * 2 + 3);
                pen.fillStyle = ink;
                pixel(x + i, y - dy);
                pixel(x + i, y + dy);
            }
            pen.restore();
        } else {
            x += 4 * Math.sin(id + age * 5);
            y -= age * 20;
            pen.fillStyle = paper;
            pixel(x - 1, y - 1, size + 2, size + 3);
            pen.fillStyle = ink;
            pixel(x, y, size, size + 1);
            if (size === 3) pixel(x + 1, y - 2, 1, 2);
        }
    }

    function paint(now) {
        const t = (now - start) / 1000;
        lastPaint = now;
        pen.clearRect(0, 0, width, height);
        pen.fillStyle = ink;
        const elapsed = t * .74;
        animations[theme](elapsed);
        clicks = clicks.filter(click => t - click.time < (click.flight ? 32 : 3));
        for (const click of clicks) respond(click, t);
        trail = trail.filter(point => t - point.time < 1);
        for (const point of trail) trace(point, t);
        if (theme === "japan" && boat.naturalWidth) {
            pen.drawImage(boat, Math.round(520 + 98 * Math.sin(.4 - elapsed * .048)), 401 + Math.round(Math.sin(elapsed * 1.2)));
        }
    }

    function animate(now) {
        const interval = trail.length ? 32 : 64;
        const tick = Math.floor((now - start) / interval);
        if (tick > Math.floor((lastPaint - start) / interval)) paint(start + tick * interval);
        frame = requestAnimationFrame(animate);
    }

    function position(event) {
        const bounds = canvas.getBoundingClientRect();
        return {
            x: Math.round((event.clientX - bounds.left) * width / bounds.width),
            y: Math.round((event.clientY - bounds.top) * height / bounds.height),
            time: (performance.now() - start) / 1000,
        };
    }

    scene.addEventListener("pointermove", event => {
        if (!frame || event.pointerType === "touch") return;
        const point = position(event);
        const origin = previous && point.time - previous.time <= .16 ? previous : point;
        const dx = point.x - origin.x;
        const dy = point.y - origin.y;
        const distance = Math.hypot(dx, dy);
        const brush = theme === "japan";
        const spacing = brush ? 1 : 16;
        const limit = brush ? 72 : 28;
        if (origin !== point && distance < spacing) return;
        const steps = Math.min(brush ? limit : 12, Math.max(1, Math.floor(distance / spacing)));
        for (let i = 1; i <= steps; i++) {
            trail.push({
                x: origin.x + dx * i / steps,
                y: origin.y + dy * i / steps,
                time: point.time,
                id: sequence++,
            });
        }
        if (trail.length > limit) trail.splice(0, trail.length - limit);
        previous = point;
    });
    scene.addEventListener("pointerleave", () => { previous = null; });
    scene.addEventListener("click", event => {
        if (!frame) return;
        const point = position(event);
        const flight = theme in flightPaths && !overWater(point.x, point.y);
        clicks.push({ ...point, flight });
        if (clicks.length > 4) clicks.shift();
    });

    function sync() {
        cancelAnimationFrame(frame);
        frame = null;
        const colors = getComputedStyle(scene);
        ink = colors.getPropertyValue("--ink");
        paper = colors.getPropertyValue("--paper");
        theme = document.documentElement.dataset.theme;
        start = performance.now();
        clicks = [];
        trail = [];
        previous = null;
        paint(start);
        if (document.body.dataset.motion === "on") frame = requestAnimationFrame(animate);
    }

    boat.onload = sync;
    boat.src = "scenes/boat.png";
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    observer.observe(document.body, { attributeFilter: ["data-motion"] });
    sync();
})();
