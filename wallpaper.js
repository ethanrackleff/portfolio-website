(() => {
    const scene = document.querySelector(".wallpaper");
    const canvas = scene.querySelector("canvas");
    const pen = canvas.getContext("2d");
    const { width, height } = canvas;
    const flock = [[0, 0, 7], [-22, -12, 6], [-49, 8, 5], [17, 15, 5], [-37, 27, 4], [43, -7, 5]];
    const stars = [[622, 155], [754, 113], [706, 58], [833, 82], [531, 55], [130, 82], [180, 44], [384, 35], [480, 20]];
    const glyphs = [[7,5,5,5,7], [2,6,2,2,7], [7,1,7,4,7], [7,1,6,1,7], [4,4,7,2,2], [2,7,2,2,7], [5,5,2,5,5]];
    const car = [
        "    #######    ",
        "   #..#....#   ",
        "  #..#......#  ",
        "###############",
        "#.###.....###.#",
        "#.............#",
        " ############# ",
        " ##         ## ",
    ];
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

    function birds(x, y, t, spread = 1, count = flock.length) {
        for (let i = 0; i < count; i++) {
            const [dx, dy, span] = flock[i];
            const beat = t * (5.8 + i / 4) + i;
            const lift = Math.sin(beat * .45) < -.55 ? 3 : 1 + Math.sin(beat) * 3;
            const cx = Math.round(x + dx * spread);
            const cy = Math.round(y + dy * spread + Math.sin(beat / 3) * 3);
            pen.fillStyle = theme === "eink" && Math.hypot(cx - 609, cy - 114) < 48 ? paper : ink;
            for (let j = 0; j <= span; j++) {
                const rise = lift * Math.sin(j / span * Math.PI / 2);
                pixel(cx - j, cy - rise, 1, span > 5 ? 2 : 1);
                pixel(cx + j, cy - rise, 1, span > 5 ? 2 : 1);
            }
        }
    }

    function ripple(x, y, age) {
        for (const delay of [0, .42, .82]) {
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
    }

    function lake(t) {
        const alpine = theme === "alpine";
        const top = alpine ? 391 : 358;
        birds((670 + t * (alpine ? 38 : 21)) % 997 - 63, 91 + 18 * Math.sin(t * .32), t, 1, alpine ? 6 : 3);
        if (alpine) {
            birds((163 + t * 30) % 997 - 63, 127 + 12 * Math.cos(t * .45), t, .85, 3);
            pen.fillStyle = paper;
            for (let i = 0; i < 16; i++) {
                const x = (i * 293 + t * (5 + i % 4)) % 1040 - 110;
                const y = 36 + i * 13 % 64;
                pixel(x, y, 25 + i % 7 * 8);
                pixel(x + 14, y - 2, 20 + i % 5 * 3);
                pixel(x - 10, y, 6);
            }
        }
        for (let i = 0; i < 80; i++) {
            const x = 360 + (i * 137) % 380 + Math.sin(t * 1.3 + i) * 16;
            const y = top + i * 89 % 125;
            const length = Math.round(9 + 9 * Math.sin(t * 2 + i));
            pen.fillStyle = alpine && i % 2 ? paper : ink;
            if (length) pixel(x, y, length);
        }
        pen.fillStyle = ink;
        ripple(635 + Math.sin(Math.floor(t / 3.7)) * 64, 467 + Math.floor(t / 3.7) % 3 * 14, t % 3.7);
        ripple(400 + Math.cos(Math.floor((t + 1.5) / 4)) * 57, 413, (t + 1.5) % 4);
        if (alpine) ripple(525 + 56 * Math.sin(Math.floor((t + .9) / 3)), 443, (t + .9) % 3);
        if (!alpine && boat.naturalWidth) {
            pen.drawImage(boat, Math.round(529 + 83 * Math.sin(.36 - t * .061)), 401 + Math.round(Math.sin(t * 1.6)));
        }
    }

    function winter(t) {
        pen.fillStyle = paper;
        for (let i = 0; i < 88; i++) {
            const h = (t * 13 + i * 31) % 78;
            const wind = h * .42 + Math.sin(h / 10 - t) * 4;
            const spread = Math.sin(i * 81) * (3 + h * .12);
            if (i % 6 >= h / 16) pixel(737 - wind + spread, 185 - h, 2, 2);
        }
        for (let i = 0; i < 200; i++) {
            const layer = i % 4;
            const x = (i * 137 + t * (4 + layer) + 8 * Math.sin(t + i) + width) % width;
            const y = (i * 93 + t * (12 + layer * 6)) % height;
            if (layer === 3) sparkle(x, y, 1);
            else pixel(x, y, 1 + layer % 2, 1 + layer % 2);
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
            const size = Math.round(3 + Math.sin(t * 2.1 + i * 1.5) * 3);
            pen.fillStyle = paper;
            sparkle(x, y, 5);
            pen.fillStyle = ink;
            sparkle(x, y, size);
        });
        for (let i = 0; i < 34; i++) {
            const x = (71 + i * 113) % width;
            if (x < 610 || x > 701) sparkle(x, 24 + i * 31 % 104, Math.sin(i + t * 2) > .91 ? 2 : 0);
        }
        meteor(823 - (Math.floor(t / 6) * 203 % 590), 47, t % 6);
    }

    function stream(x, y, seed, floor = height, length = 9) {
        for (let j = 0; j < length; j++) {
            const top = Math.floor(y / 8) * 8 - j * 8;
            if (top < 0 || top > floor || (j > 4 && (j + seed) % 3 === 0)) continue;
            const glyph = glyphs[(seed + top / 4) % glyphs.length];
            for (let row = 0; row < 5; row++) {
                for (let col = 0; col < 3; col++) {
                    if (glyph[row] & (1 << col)) pixel(x - col, top + row);
                }
            }
        }
    }

    function city(t) {
        for (let i = 0; i < 50; i++) {
            const y = (t * (28 + i % 6 * 9) + i * 57) % 334;
            if (y < 286) stream(10 + i * 17, y, i, 212);
        }
        if (t % 2 < .9) sparkle(687, 72, 3);
        if (t % 1 > .5) {
            pen.fillStyle = paper;
            pixel(738, 331, 9, 2);
        }
    }

    function desert(t) {
        for (let i = 0; i < 24; i++) {
            const x = (i * 183 + t * (19 + i % 7 * 3)) % width;
            pixel(x, 46 + i * 7 % 65, 6 + i % 6 * 4);
            pixel(x - 5, 46 + i * 7 % 65, 3);
        }
        const p = ((t + 6) % 18 / 16) ** 2;
        if (p < .1 || p > 1.15) return;
        const x = 669 + 111 * Math.sin(2.1 * Math.PI * p) * p ** .57 - 154 * p ** 1.43 + 64 * p ** 1.52;
        const y = 305 + 245 * p;
        const size = Math.max(1, Math.round(p * 4));
        car.forEach((row, j) => {
            for (let i = 0; i < row.length; i++) {
                if (row[i] === " ") continue;
                pen.fillStyle = row[i] === "#" ? ink : paper;
                pixel(x + (i - 7) * size, y + (j - 7) * size, size, size);
            }
        });
    }

    const animations = { alpine: lake, eink: lake, softWhite: winter, midnight: night, matrix: city, amber: desert };

    function respond({ x, y, flight, time }, t) {
        const age = Math.max(0, t - time);
        pen.fillStyle = ink;
        if (theme === "matrix") {
            for (let i = -2; i <= 2; i++) stream(x + i * 10, y + age * (64 + i * 9), i + 5);
        } else if (theme === "midnight") meteor(x, y, age);
        else if (theme === "softWhite" || theme === "amber") {
            pen.fillStyle = theme === "softWhite" ? paper : ink;
            for (let i = 0; i < 44; i++) {
                const radius = (i % 13 + 6) * Math.sqrt(age) * 3;
                sparkle(x + Math.sin(i * 5) * radius + age * 21, y + Math.cos(i * 5) * radius + age ** 2 * 16, age < 1.8 ? 1 : 0);
            }
        } else if (flight) birds(x + age * 41, y - age * 24, age, Math.min(age, 1));
        else ripple(x, y, age);
    }

    function overWater(x, y) {
        if (theme === "eink") return y > 350;
        return theme === "alpine" && y >= 372 && x > 90 + (y - 372) * 2 && x < 815 - (y - 372) * .5;
    }

    function trace({ x, y, time, id }, t) {
        const age = Math.max(0, t - time);
        const size = Math.ceil((1 - age) * 3);
        pen.fillStyle = ink;
        if (theme === "matrix") {
            y += age * 38;
            pen.fillStyle = paper;
            pixel(x - 3, Math.floor(y / 8) * 8 - (size - 1) * 8 - 1, 5, size * 8);
            pen.fillStyle = ink;
            stream(x, y, id, height, size);
        } else if (theme === "midnight" || theme === "softWhite") {
            const snow = theme === "softWhite";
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
        } else if (theme === "amber") {
            x += age * 36;
            y += Math.sin(age * 6 + id) * 4;
            pen.fillStyle = paper;
            pixel(x, y - 1, size * 4 + 2, 3);
            pen.fillStyle = ink;
            pixel(x + 1, y, size * 4);
            pixel(x - 4, y, 2);
        } else if (overWater(x, y)) {
            if (id % 2) return;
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
        } else if (theme === "eink") {
            pixel(x - size, y - size + 1, size * 2 + 1, size * 2 - 1);
            pixel(x - size + 1, y - size, size * 2 - 1, size * 2 + 1);
            pixel(x + 3 * Math.sin(id), y + age * 11);
        } else {
            x += 6 * Math.sin(id + age * 5);
            y += age * 19;
            const side = id % 2 ? 1 : -1;
            pen.fillStyle = paper;
            pixel(x - size, y - size, size * 2 + 1, size * 2 + 1);
            pen.fillStyle = ink;
            for (let i = 1 - size; i < size; i++) pixel(x + i * side, y + i - 1, 1, size);
        }
    }

    function paint(now) {
        const t = (now - start) / 1000;
        lastPaint = now;
        pen.clearRect(0, 0, width, height);
        pen.fillStyle = ink;
        animations[theme](t);
        clicks = clicks.filter(click => t - click.time < (click.flight ? 24 : 3));
        for (const click of clicks) respond(click, t);
        trail = trail.filter(point => t - point.time < 1);
        for (const point of trail) trace(point, t);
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
        const spacing = theme === "eink" && !overWater(point.x, point.y) ? 3 : 12;
        if (origin !== point && distance < spacing) return;
        const steps = Math.min(12, Math.max(1, Math.floor(distance / spacing)));
        for (let i = 1; i <= steps; i++) {
            trail.push({
                x: origin.x + dx * i / steps,
                y: origin.y + dy * i / steps,
                time: point.time,
                id: sequence++,
            });
        }
        if (trail.length > 48) trail.splice(0, trail.length - 48);
        previous = point;
    });
    scene.addEventListener("pointerleave", () => { previous = null; });
    scene.addEventListener("click", event => {
        if (!frame) return;
        const point = position(event);
        const flight = animations[theme] === lake && !overWater(point.x, point.y);
        clicks.push({ ...point, flight });
        if (clicks.length > 8) clicks.shift();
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
