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
    const notes = [...portfolio.notes, ...portfolio.photos];
    const pages = [...portfolio.sections, ...portfolio.posts, ...notes];
    const folders = [{ key: "blog", title: "Blog" }, { key: "notes", title: "Notes" }];
    const clock = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
    const calendar = new Intl.DateTimeFormat("en-US", {
        timeZone: "UTC", month: "short", day: "numeric", year: "numeric",
    });
    let newestFirst = true;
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

    function populate(id, groups) {
        const menu = select(id);
        for (const group of groups.filter(group => group.length)) {
            if (menu.childElementCount) menu.append(document.createElement("hr"));
            for (const item of group) menu.append(link(item.key, item.title));
        }
    }

    populate("#files", [[...folders, { key: "terminal", title: "Terminal" }], portfolio.posts, notes]);
    populate("#places", [portfolio.sections]);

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

    function entry(item) {
        const row = link(item.key, "");
        row.className = "entry";
        const drawing = ["leaving-the-screen", "slow-display", "reading-a-route"].includes(item.key) ? "art-" + item.key : "sheet";
        row.innerHTML = `<svg aria-hidden="true"><use href="#${drawing}"/></svg><span></span>`;
        row.querySelector("span").textContent = item.title;
        if (item.date) {
            const date = document.createElement("time");
            date.dateTime = item.date;
            date.textContent = calendar.format(new Date(item.date));
            row.append(date);
        }
        return row;
    }

    function directory(isBlog) {
        const items = isBlog ? portfolio.posts : notes;
        pane.innerHTML = `
            <div class="intro">
                <svg aria-hidden="true"><use href="#${isBlog ? "sprout" : "notebook"}"/></svg>
                <div>
                    <h2>${isBlog ? "Hi, I’m Ethan." : "My notebook"}</h2>
                    <p>${isBlog ? "I write about the tools we live with." : "Things I read, ride, climb and carry."}</p>
                </div>
            </div>
            <div class="listing"><span></span></div>
            <div class="entries"></div>`;
        const heading = pane.querySelector(".listing");
        heading.firstElementChild.textContent = isBlog ? "Blog" : "Notes";
        const list = pane.querySelector(".entries");
        if (!items.length) {
            list.textContent = "This folder is empty.";
            return;
        }
        const sort = document.createElement("button");
        function draw() {
            const sorted = [...items];
            if (isBlog && !newestFirst) sorted.reverse();
            sort.textContent = newestFirst ? "Newest first ↓" : "Oldest first ↑";
            list.replaceChildren(...sorted.map(entry));
        }
        if (isBlog && items.length > 1) {
            sort.addEventListener("click", () => {
                newestFirst = !newestFirst;
                draw();
            });
            heading.append(sort);
        }
        draw();
        if (isBlog) {
            const footer = document.createElement("footer");
            footer.append(link("about", "About me"), link("experience", "Experience →"));
            pane.append(footer);
        }
    }

    function render(focus) {
        const key = location.hash.slice(1) || "blog";
        if (key === "terminal" && current !== key) beforeTerminal = current;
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
        title.textContent = isTerminal ? "Terminal" : page?.title || folders.find(item => item.key === parent).title;
        document.title = "Ethan Rackleff — " + title.textContent;
        if (isTerminal) {
            prompt.focus({ preventScroll: true });
            terminal.scrollTop = terminal.scrollHeight;
        } else {
            if (documentKey !== lastPage) {
                documentKey = lastPage;
                if (page) {
                    portfolio.render(pane, page.key);
                    const back = link(parent, parent === "notes" ? "← Notes" : "← Blog");
                    back.className = "back";
                    pane.prepend(back);
                } else directory(parent === "blog");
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
            viewer.classList.contains("expanded") || matchMedia("(max-width: 760px)").matches) return;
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
