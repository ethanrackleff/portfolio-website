const settings = (() => {
    const choices = {
        alpine: "Alpine", eink: "E Ink", softWhite: "Soft White",
        midnight: "Midnight", matrix: "Matrix", amber: "Amber",
    };
    const panel = document.querySelector("#settings");
    const group = panel.querySelector(".themes");
    const wallpaper = panel.querySelector("#show-art");
    const motion = panel.querySelector("#motion");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const toggle = document.querySelector("#toggle-art");
    const root = document.documentElement;
    const storageKey = "workstation.preferences";

    for (const [value, name] of Object.entries(choices)) {
        const label = document.createElement("label");
        label.innerHTML = `
            <svg data-theme="${value}" viewBox="0 0 880 550" aria-hidden="true">
                <filter id="tint-${value}" color-interpolation-filters="sRGB">
                    <feFlood flood-color="currentColor"/>
                    <feComposite in2="SourceAlpha" operator="in"/>
                </filter>
                <image href="scenes/${value}.png" width="880" height="550" filter="url(#tint-${value})"/>
                ${value === "eink" ? '<image href="scenes/boat.png" x="558" y="401" width="168" height="66"/>' : ""}
            </svg>
            <span><input type="radio" name="theme" value="${value}"> ${name}</span>`;
        group.append(label);
    }

    let saved;
    try {
        saved = JSON.parse(localStorage.getItem(storageKey));
    } catch {}
    const preview = location.protocol === "file:";
    let animate = saved?.motion;
    if (animate == null && !preview && saved?.animate === false) animate = false;
    wallpaper.checked = saved?.wallpaper !== false;
    root.dataset.theme = Object.hasOwn(choices, saved?.theme) ? saved.theme : "alpine";

    function refresh() {
        const theme = root.dataset.theme;
        panel.querySelector(`input[value="${theme}"]`).checked = true;
        const image = document.querySelector(".wallpaper img");
        const path = "scenes/" + theme + ".png";
        if (image.getAttribute("src") !== path) image.src = path;
        document.querySelector(".workspace").classList.toggle("plain", !wallpaper.checked);
        toggle.textContent = wallpaper.checked ? "Hide wallpaper" : "Show wallpaper";
        motion.disabled = !wallpaper.checked;
        motion.checked = wallpaper.checked && (animate ?? (preview || !reduced.matches));
        const state = motion.checked ? "on" : "off";
        if (document.body.dataset.motion !== state) document.body.dataset.motion = state;
    }

    function save() {
        refresh();
        try {
            localStorage.setItem(storageKey, JSON.stringify({
                theme: root.dataset.theme, wallpaper: wallpaper.checked, motion: animate,
            }));
        } catch {}
    }

    function setTheme(name) {
        const query = name.toLowerCase().replace(/[ -]/g, "");
        const key = query === "default" ? "alpine" : Object.keys(choices).find(key => key.toLowerCase() === query);
        if (!key) return false;
        root.dataset.theme = key;
        save();
        return true;
    }

    panel.addEventListener("change", event => {
        if (event.target.name === "theme") return setTheme(event.target.value);
        if (event.target === motion) animate = motion.checked;
        save();
    });
    toggle.onclick = () => {
        wallpaper.checked = !wallpaper.checked;
        save();
    };
    for (const opener of document.querySelectorAll(".brand, [data-settings]")) {
        opener.addEventListener("click", () => {
            panel.showModal();
            panel.querySelector("input[name=theme]:checked").focus();
        });
    }
    panel.querySelector(".title-bar button").onclick = () => panel.close();
    panel.addEventListener("click", event => {
        if (event.target === panel) panel.close();
    });
    reduced.addEventListener("change", refresh);
    refresh();
    return { themes: Object.keys(choices), setTheme };
})();
