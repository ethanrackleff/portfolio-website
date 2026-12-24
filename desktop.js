(() => {
    const select = selector => document.querySelector(selector);
    const desk = select(".workspace");
    const viewer = select(".viewer");
    const pane = select("#documents");
    const terminal = select(".terminal");
    const prompt = terminal.querySelector("input");
    const title = select("#window-title");
    const bar = select("#bar");
    const zoom = select("#zoom");
    const menus = [...document.querySelectorAll(".menus details")];
    const applications = new Map([
        ["bikes", { icon: "art-leaving-the-screen", mount: mountBikes }],
        ["gear", { icon: "art-slow-display", mount: mountGear }],
        ["routes", { icon: "routes-icon", mount: mountRoutes }],
    ]);
    let unmount;
    const notes = [...portfolio.notes, { key: "routes", title: "Favorite Routes" }, ...portfolio.photos];
    const pages = [...portfolio.sections, ...portfolio.posts, ...notes];
    const folders = [{ key: "blog", title: "Blog" }, { key: "notes", title: "Notes" }];
    const clock = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
    const calendar = new Intl.DateTimeFormat("en-US", {
        timeZone: "UTC", month: "short", day: "numeric", year: "numeric",
    });
    let lastPage = "blog";
    let beforeTerminal = "blog";
    let current = "blog";
    let documentKey;

    function tick() {
        select("#time").textContent = clock.format(new Date());
        setTimeout(tick, 60000 - Date.now() % 60000);
    }

    function link(key, label) {
        const anchor = document.createElement("a");
        anchor.href = "#" + key;
        anchor.textContent = label;
        return anchor;
    }

    function addMenuGroup(selector, items, heading) {
        if (!items.length) return;
        const menu = select(selector);
        if (menu.childElementCount) menu.append(document.createElement("hr"));
        if (heading) {
            const label = document.createElement("h2");
            label.textContent = heading;
            menu.append(label);
        }
        for (const item of items) menu.append(link(item.key, displayName(item)));
    }

    addMenuGroup("#files", portfolio.posts, "Blog posts");
    addMenuGroup("#files", notes, "Files");
    addMenuGroup("#places", [...folders, { key: "terminal", title: "Terminal" }]);
    addMenuGroup("#places", portfolio.sections);

    function closeMenus(except) {
        for (const menu of menus) {
            if (menu !== except) menu.open = false;
        }
    }

    document.addEventListener("click", event => {
        const summary = event.target.closest(".menus summary");
        closeMenus(summary?.parentElement);
    });
    document.addEventListener("focusin", event => closeMenus(event.target.closest(".menus details")));
    document.addEventListener("keydown", event => {
        if (select("dialog[open]")) return;
        if (event.key === "`" && !event.ctrlKey && !event.altKey && !event.metaKey &&
            !event.target.closest("input,textarea,select,[contenteditable]")) {
            event.preventDefault();
            closeMenus();
            if (current === "terminal") prompt.focus();
            else location.hash = "terminal";
            return;
        }
        if (event.key !== "Escape") return;
        const open = menus.find(menu => menu.open);
        if (open) {
            open.querySelector("summary").focus();
            closeMenus();
        } else if (!viewer.hidden) {
            select("#close").click();
        }
    });

    const views = { blog: "list", notes: "list" };
    const orders = { blog: { by: "date", asc: false }, notes: { by: "name", asc: true } };
    const bytes = new TextEncoder();

    function displayName(item) {
        const markdown = (portfolio.notes.includes(item) && !applications.has(item.key)) || item.key === "experience" || item.key === "projects";
        return markdown ? item.title + ".md" : item.title;
    }

    function entry(file) {
        const row = link(file.item.key, "");
        row.className = "entry";
        const art = document.getElementById("art-" + file.item.key);
        const app = applications.get(file.item.key);
        const drawing = app
            ? `<svg aria-hidden="true"><use href="#${app.icon}"/></svg>`
            : art
                ? `<svg viewBox="0 0 40 48" aria-hidden="true"><use href="#file"/><use href="#${art.id}" x="6" y="11" width="28" height="28"/></svg>`
                : '<svg aria-hidden="true"><use href="#sheet"/></svg>';
        row.innerHTML = drawing + "<span></span>";
        row.querySelector("span").textContent = file.name;
        if (app) row.classList.add("app-entry");
        if (file.item.date) {
            const date = document.createElement("time");
            date.dateTime = file.item.date;
            date.textContent = calendar.format(new Date(file.item.date));
            row.append(date);
        }
        const size = document.createElement("small");
        if (app) size.textContent = "Application";
        else if (!file.item.markdown) size.textContent = "—";
        else size.textContent = file.size < 1024 ? file.size + " B" : (file.size / 1024).toFixed(1) + " KB";
        row.append(size);
        return row;
    }

    function directory(key) {
        const isBlog = key === "blog";
        const files = (isBlog ? portfolio.posts : notes).map(item => ({
            item, name: displayName(item), size: applications.has(item.key) ? -1 : bytes.encode(item.markdown || "").length,
        }));
        pane.innerHTML = `
            <div class="folder-head">
                <svg aria-hidden="true"><use href="#${isBlog ? "sprout" : "notebook-header"}"/></svg>
                <div>
                    <h2>${isBlog ? "the things bouncing around in my head" : "My notebook"}</h2>
                    ${isBlog ? "" : "<p>Things I read, ride, climb and carry.</p>"}
                </div>
            </div>
            <div class="toolbar">
                <span>${files.length} ${files.length === 1 ? "item" : "items"}</span>
                <div role="group" aria-label="Folder view">
                    <button data-view="list" aria-label="List view" title="List view"><svg aria-hidden="true"><use href="#list-view"/></svg></button>
                    <button data-view="grid" aria-label="Icon view" title="Icon view"><svg aria-hidden="true"><use href="#grid-view"/></svg></button>
                </div>
            </div>
            <div class="files ${key}">
                <div class="columns">
                    <button data-sort="name">Name</button>
                    ${isBlog ? '<button data-sort="date">Published</button>' : ""}
                    <button data-sort="size">${isBlog ? "Size" : "Size / kind"}</button>
                </div>
                <div class="entries"></div>
            </div>`;

        const list = pane.querySelector(".entries");
        const order = orders[key];
        const switches = pane.querySelectorAll("[data-view]");
        const columns = pane.querySelectorAll("[data-sort]");

        function changeView(view) {
            views[key] = view;
            pane.querySelector(".files").classList.toggle("grid", view === "grid");
            for (const button of switches) button.setAttribute("aria-pressed", button.dataset.view === view);
        }

        function draw() {
            for (const column of columns) {
                const selected = column.dataset.sort === order.by;
                const ascending = selected ? !order.asc : column.dataset.sort === "name";
                column.dataset.direction = selected ? (order.asc ? "↑" : "↓") : "";
                column.title = "Sort by " + column.textContent.toLowerCase() + (ascending ? " ascending" : " descending");
                column.setAttribute("aria-label", column.title);
            }
            files.sort((a, b) => {
                const direction = order.asc ? 1 : -1;
                if (order.by === "size") return direction * (a.size - b.size);
                if (order.by === "date") return direction * a.item.date.localeCompare(b.item.date);
                return direction * a.name.localeCompare(b.name, "en");
            });
            list.replaceChildren(...files.map(entry));
            if (!files.length) list.textContent = "This folder is empty.";
        }

        for (const button of switches) button.onclick = () => changeView(button.dataset.view);
        for (const column of columns) {
            column.onclick = () => {
                const by = column.dataset.sort;
                order.asc = by === order.by ? !order.asc : by === "name";
                order.by = by;
                draw();
            };
        }
        changeView(views[key]);
        draw();
    }

    function render(focus) {
        const key = location.hash.slice(1) || "blog";
        if (key === "terminal" && current !== key) beforeTerminal = current;
        if (unmount && key !== current) {
            unmount();
            unmount = null;
            documentKey = undefined;
            pane.removeAttribute("data-app");
            pane.replaceChildren();
        }
        current = key;
        viewer.hidden = key === "desktop";
        select("#toggle-size").disabled = viewer.hidden;
        select("#toggle-desk").textContent = viewer.hidden ? "Reopen window" : "Show desktop";
        if (viewer.hidden) {
            document.title = "Ethan Rackleff — Desktop";
            const selected = select(".desk [aria-current]");
            selected?.removeAttribute("aria-current");
            (selected || select(".desk a")).focus({ preventScroll: true });
            return;
        }
        const page = pages.find(item => item.key === key);
        const parent = notes.includes(page) || key === "notes" ? "notes" : "blog";
        const isTerminal = key === "terminal";
        const openApp = isTerminal || portfolio.sections.includes(page) ? key : parent;
        lastPage = isTerminal ? key : page?.key || parent;
        pane.hidden = isTerminal;
        terminal.hidden = !isTerminal;
        for (const item of document.querySelectorAll(".desk a")) {
            if (item.hash === "#" + openApp) item.setAttribute("aria-current", "page");
            else item.removeAttribute("aria-current");
        }
        title.textContent = isTerminal ? "Terminal" : page ? displayName(page) : folders.find(item => item.key === parent).title;
        document.title = "Ethan Rackleff — " + title.textContent;
        if (isTerminal) {
            prompt.focus({ preventScroll: true });
            terminal.scrollTop = terminal.scrollHeight;
        } else {
            if (documentKey !== lastPage) {
                documentKey = lastPage;
                if (applications.has(key)) {
                    pane.dataset.app = key;
                    pane.innerHTML = `<div class="app-toolbar"><a class="back" href="#notes">← Notes</a></div>
                        <div class="app-content"></div>`;
                    unmount = applications.get(key).mount(pane.querySelector(".app-content"));
                } else if (page) {
                    portfolio.render(pane, page.key);
                    if (!portfolio.sections.includes(page)) {
                        const back = link(parent, parent === "notes" ? "← Notes" : "← Blog");
                        back.className = "back";
                        pane.prepend(back);
                    }
                } else directory(parent);
                pane.scrollTop = 0;
            }
            if (focus) pane.focus({ preventScroll: true });
        }
        contain();
    }

    function setSize() {
        const expanded = viewer.classList.toggle("expanded");
        const label = expanded ? "Restore window" : "Zoom window";
        select("#toggle-size").textContent = zoom.title = label;
        zoom.setAttribute("aria-label", label);
        contain();
    }

    select("#close").onclick = () => {
        location.hash = current === "terminal" ? beforeTerminal : "desktop";
    };
    select(".desk [href='#terminal']").addEventListener("click", () => {
        if (current === "terminal") prompt.focus();
    });
    select("#toggle-desk").onclick = () => { location.hash = viewer.hidden ? lastPage : "desktop"; };
    select("#toggle-size").onclick = zoom.onclick = setSize;
    bar.ondblclick = event => {
        if (!event.target.closest("button")) setSize();
    };

    function contain(left = viewer.offsetLeft, top = viewer.offsetTop) {
        if (viewer.hidden || viewer.classList.contains("expanded") || !viewer.style.left) return;
        viewer.style.left = Math.max(0, Math.min(desk.clientWidth - viewer.offsetWidth - 5, left)) + "px";
        viewer.style.top = Math.max(0, Math.min(desk.clientHeight - viewer.offsetHeight - 5, top)) + "px";
    }

    let drag;
    bar.addEventListener("pointerdown", event => {
        if (event.target.closest("button") || event.button !== 0 || !event.isPrimary ||
            viewer.classList.contains("expanded") || matchMedia("(max-width: 760px), (max-aspect-ratio: 6/5)").matches) return;
        drag = { x: event.clientX - viewer.offsetLeft, y: event.clientY - viewer.offsetTop };
        bar.setPointerCapture(event.pointerId);
    });
    bar.addEventListener("pointermove", event => {
        if (!drag || !bar.hasPointerCapture(event.pointerId)) return;
        viewer.style.left = "0px";
        contain(event.clientX - drag.x, event.clientY - drag.y);
    });
    bar.addEventListener("lostpointercapture", () => { drag = undefined; });
    window.addEventListener("resize", () => contain());
    window.addEventListener("hashchange", () => render(true));
    tick();
    render(false);
})();
