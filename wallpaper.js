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
    let visible = false;
    let theme, ink, paper, start, timer;
    let clicks = [];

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
        birds((723 + t * (alpine ? 27 : 17)) % 997 - 63, 94 + 18 * Math.sin(t * .32), t, 1, alpine ? 6 : 3);
        for (let i = 0; i < 56; i++) {
            const x = 360 + (i * 137) % 380 + Math.sin(t + i) * 12;
            const y = top + i * 89 % 125;
            const length = Math.round(7 + 7 * Math.sin(t * 2 + i));
            pen.fillStyle = alpine && i % 2 ? paper : ink;
            if (length) pixel(x, y, length);
        }
        pen.fillStyle = ink;
        ripple(635 + Math.sin(Math.floor(t / 3.7)) * 64, 467 + Math.floor(t / 3.7) % 3 * 14, t % 3.7);
        ripple(400 + Math.cos(Math.floor((t + 1.5) / 4)) * 57, 413, (t + 1.5) % 4);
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

    function stream(x, y, seed, floor = height) {
        for (let j = 0; j < 9; j++) {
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
        const age = t - time;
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

    function paint() {
        const t = (performance.now() - start) / 1000;
        pen.clearRect(0, 0, width, height);
        pen.fillStyle = ink;
        animations[theme](t);
        clicks = clicks.filter(click => t - click.time < (click.flight ? 24 : 3));
        for (const click of clicks) respond(click, t);
        timer = setTimeout(paint, 90);
    }

    scene.addEventListener("click", event => {
        if (!timer) return;
        const bounds = canvas.getBoundingClientRect();
        const x = Math.round((event.clientX - bounds.left) * width / bounds.width);
        const y = Math.round((event.clientY - bounds.top) * height / bounds.height);
        const water = theme === "eink" ? y > 350
            : y >= 372 && x > 90 + (y - 372) * 2 && x < 815 - (y - 372) * .5;
        const flight = animations[theme] === lake && !water;
        clicks.push({ x, y, flight, time: (performance.now() - start) / 1000 });
        if (clicks.length > 8) clicks.shift();
    });

    function sync() {
        clearTimeout(timer);
        timer = null;
        const colors = getComputedStyle(scene);
        ink = colors.getPropertyValue("--ink");
        paper = colors.getPropertyValue("--paper");
        theme = document.documentElement.dataset.theme;
        start = performance.now();
        clicks = [];
        if (visible && !document.hidden && !scene.parentElement.classList.contains("plain") && document.body.dataset.motion === "on") {
            paint();
        } else {
            pen.clearRect(0, 0, width, height);
            pen.fillStyle = ink;
            animations[theme](0);
        }
    }

    boat.onload = sync;
    boat.src = "scenes/boat.png";
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
    }).observe(scene);
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    observer.observe(document.body, { attributeFilter: ["data-motion"] });
    observer.observe(scene.parentElement, { attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", sync);
    sync();
})();
