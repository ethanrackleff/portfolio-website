(() => {
    const scene = document.querySelector(".wallpaper");
    const canvas = scene.querySelector("canvas");
    const pen = canvas.getContext("2d");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const flock = [[0,0,7], [-22,-12,6], [-49,8,5], [17,15,5], [-37,27,4], [43,-7,5]];
    const regions = [];
    let visible = false;
    let running = false;
    let timer;
    let effects = [];
    let nextFlight, nextRipple;

    function erase() {
        for (const area of regions) pen.clearRect(...area);
        regions.length = 0;
    }

    function bird(x, y, span, lift) {
        for (let i = 0; i <= span; i++) {
            const rise = Math.round(lift * Math.sin(i / span * Math.PI / 2));
            pen.fillRect(x - i, y - rise, 1, span > 5 ? 2 : 1);
            pen.fillRect(x + i, y - rise, 1, span > 5 ? 2 : 1);
        }
    }

    function flight(x, y, age, burst) {
        const spread = burst ? Math.min(age * .9, 1) : 1;
        const center = x + age * (burst ? 41 : 32);
        const altitude = y - age * (burst ? 24 : 4);
        regions.push([Math.floor(center) - 60, Math.floor(altitude) - 23, 118, 62]);
        flock.forEach(([dx, dy, span], i) => {
            const beat = age * (5.8 + i / 4) + i;
            const lift = !age || Math.sin(beat * .45) < -.55 ? 3 : Math.round(1 + Math.sin(beat) * 3);
            bird(Math.round(center + dx * spread), Math.round(altitude + dy * spread + Math.sin(beat / 3) * 3), span, lift);
        });
        return center < 942 && altitude > -36;
    }

    function ripple(x, y, age) {
        regions.push([x - 41, y - 9, 83, 19]);
        for (const delay of [0, .42, .82]) {
            const t = (age - delay) / 1.65;
            if (t < 0 || t >= 1) continue;
            const radius = 3 + Math.round(37 * Math.sqrt(t));
            for (let i = -radius; i <= radius; i++) {
                if (t > .65 && (i + radius) % 9 < (t - .65) * 25) continue;
                const dy = Math.round(Math.sqrt(radius ** 2 - i ** 2) / 5);
                pen.fillRect(x + i, y - dy, 1, 1);
                pen.fillRect(x + i, y + dy, 1, 1);
            }
        }
        return age < 2.5;
    }

    function paint() {
        clearTimeout(timer);
        const now = performance.now();
        if (now >= nextFlight) {
            effects.push({ draw: flight, x: 514, y: 122, start: now });
            nextFlight = now + 32000;
        }
        if (now >= nextRipple) {
            effects.push({ draw: ripple, x: 649, y: 452, start: now });
            nextRipple = now + 11500;
        }
        erase();
        effects = effects.filter(e => e.draw(e.x, e.y, (now - e.start) / 1000, e.burst));
        timer = setTimeout(paint, effects.length ? 100 : Math.min(nextFlight, nextRipple) - now);
    }

    scene.addEventListener("click", event => {
        if (!running) return;
        const bounds = canvas.getBoundingClientRect();
        const x = Math.round((event.clientX - bounds.left) * 880 / bounds.width);
        const y = Math.round((event.clientY - bounds.top) * 550 / bounds.height);
        const lake = y >= 372 && x > 90 + (y - 372) * 2 && x < 815 - (y - 372) * .5;
        effects.push({ draw: lake ? ripple : flight, x, y, start: performance.now(), burst: true });
        if (effects.length > 8) effects.shift();
        paint();
    });

    function sync() {
        const active = visible && !document.hidden && !scene.parentElement.classList.contains("plain")
            && !reduced.matches && document.body.dataset.motion !== "off";
        pen.fillStyle = getComputedStyle(scene).getPropertyValue("--ink");
        if (active && running) return paint();
        running = active;
        if (running) {
            const now = performance.now();
            nextFlight = now + 32000;
            nextRipple = now + 2800;
            effects = [{ draw: flight, x: 660, y: 96, start: now }];
            paint();
        } else {
            clearTimeout(timer);
            erase();
            flight(660, 96, 0, false);
        }
    }

    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
    }).observe(scene);
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    observer.observe(document.body, { attributeFilter: ["data-motion"] });
    observer.observe(scene.parentElement, { attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    sync();
})();
