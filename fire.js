function burnDesktop() {
    const { body, documentElement: root } = document;
    if (body.inert) return;
    document.activeElement.blur();
    body.inert = true;
    body.dataset.motion = "off";
    root.style.cursor = "none";
    root.style.overflow = "hidden";
    window.addEventListener("keydown", event => event.stopImmediatePropagation(), true);
    window.addEventListener("hashchange", event => event.stopImmediatePropagation(), true);

    const screen = document.createElement("canvas");
    screen.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:2147483647;image-rendering:pixelated";
    body.append(screen);
    const pen = screen.getContext("2d");
    const palette = [
        [0, 0, 0], [39, 13, 23], [91, 21, 23], [148, 31, 20], [209, 49, 18],
        [244, 86, 21], [255, 137, 27], [255, 194, 49], [255, 231, 112], [255, 246, 194],
    ].map(rgb => [...rgb, 255]);
    const values = Float32Array.from({ length: 4096 }, () => Math.random() * 2 - 1);
    const sample = (x, y) => values[(x & 63) + (y & 63) * 64];
    function noise(x, y) {
        const i = Math.floor(x), j = Math.floor(y);
        const u = x - i, v = y - j;
        const a = sample(i, j) * (1 - u) + sample(i + 1, j) * u;
        const b = sample(i, j + 1) * (1 - u) + sample(i + 1, j + 1) * u;
        return a * (1 - v) + b * v;
    }

    let frame;
    function draw(t) {
        const scale = Math.max(3, innerWidth / 380, innerHeight / 212);
        const w = Math.ceil(innerWidth / scale), h = Math.ceil(innerHeight / scale);
        if (!frame || w !== screen.width || h !== screen.height) {
            screen.width = w;
            screen.height = h;
            frame = pen.createImageData(w, h);
        }
        const pixels = frame.data;
        pixels.fill(0);
        const height = h * .228 * Math.min(1, 2 * t);
        for (let x = 0; x < w; x++) {
            const edge = h * (1.1 - t * .244 + Math.abs(x / w - .5) * .23
                + noise(x / 36, 2) * .073 + noise(x / 11, 6) * .027);
            for (let y = Math.max(0, Math.floor(edge - height * 1.65)); y < h; y++) {
                const offset = 4 * (y * w + x);
                const rise = (edge - y) / height;
                if (rise < -.72) {
                    pixels[offset + 3] = 255;
                    continue;
                }
                const drift = noise(x / 11, y / 9 + t * 7) * 4;
                const plume = noise((x + drift) / 5, y / 14 + t * 5);
                const grain = noise(x / 2, y / 3 + t * 21);
                const heat = .87 - (rise > 0 ? rise * 1.13 : -rise * 2.35)
                    + plume * .64 + grain * .24 + ((x ^ y) & 1) * .07;
                if (rise > 0 && heat < .14) continue;
                const level = Math.max(0, Math.min(9, Math.floor(heat * 9)));
                pixels.set(palette[level], offset);
            }
        }
        pen.putImageData(frame, 0, 0);
        for (let i = 0; i < w / 3; i++) {
            const age = (t * .92 + i * .69) % 1;
            const x = i * 91 % w + Math.sin(i + t * 6) * 2 + age * 8;
            const y = h * (1.16 - t * .244) - age * height * (1.25 + Math.sin(i) * .88);
            pen.fillStyle = age < .6 ? "#ffb42e" : "#b33717";
            pen.fillRect(Math.round(x), Math.round(y), 1, i % 5 ? 1 : 2);
        }
    }

    function finish() {
        root.style.background = "black";
        body.hidden = true;
        screen.remove();
        document.title = "Reload to restore the desktop";
    }

    if (location.protocol !== "file:" && matchMedia("(prefers-reduced-motion: reduce)").matches) {
        draw(2.3);
        setTimeout(finish, 800);
        return;
    }
    const start = performance.now();
    let last = -Infinity;
    function animate(now) {
        if (now - start >= 6000) return finish();
        if (now - last >= 40) {
            draw(.24 + (now - start) / 1000);
            last = now;
        }
        requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
}
