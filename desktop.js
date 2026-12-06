(() => {
    const icons = document.getElementById("desktop-icons");
    const title = document.getElementById("window-title");
    const content = document.getElementById("window-content");
    const windowAction = document.getElementById("window-action");
    const items = [
        { type: "terminal", label: "Terminal" },
        { type: "folder", label: "Blog" },
        { type: "markdown", label: "Gear.md", ...desktopData.gear },
        ...desktopData.photos.map(photo => ({ type: "image", ...photo })),
    ];

    let activeItem;
    let openPost;
    let selectedIcon;
    let pendingOpen;
    let touchTap;
    let terminalScroll = 0;

    function selectIcon(icon) {
        selectedIcon?.setAttribute("aria-pressed", "false");
        selectedIcon = icon;
        selectedIcon?.setAttribute("aria-pressed", "true");
    }

    function closeWindow() {
        if (activeItem?.type === "terminal") {
            terminalScroll = term.scrollTop;
            showPointer();
        }
        screen.hidden = true;
        windowAction.classList.remove("hover-cleared");
        content.replaceChildren();
        activeItem = undefined;
        setOpenPost();
    }

    function openItem(item) {
        selectIcon();
        if (activeItem === item) {
            if (item.type === "terminal") focusTerminal();
            else content.firstElementChild.focus({ preventScroll: true });
            return;
        }

        if (activeItem || pendingOpen !== undefined) {
            clearTimeout(pendingOpen);
            closeWindow();
            pendingOpen = setTimeout(() => {
                pendingOpen = undefined;
                showItem(item);
            }, 500);
        } else {
            showItem(item);
        }
    }

    function showItem(item) {
        activeItem = item;
        screen.hidden = false;

        switch (item.type) {
            case "terminal":
                title.textContent = "~/desktop/ethan-rackleff-portfolio";
                content.replaceChildren(term);
                term.scrollTop = terminalScroll;
                focusTerminal();
                break;
            case "folder":
                showBlog();
                break;
            case "markdown":
                showDocument(item, "No gear notes yet.");
                break;
            case "image":
                showImage(item);
                break;
        }
    }

    function createView(label, className = "") {
        const view = document.createElement("div");
        view.className = `window-view ${className}`.trim();
        view.tabIndex = 0;
        title.textContent = label;
        content.replaceChildren(view);
        view.focus({ preventScroll: true });
        return view;
    }

    function buttonWithLabel(label) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        return button;
    }

    function setOpenPost(post) {
        openPost = post;
        windowAction.classList.toggle("is-back", Boolean(post));
        windowAction.setAttribute("aria-label", post ? "Back to Blog" : "Close window");
    }

    const filenameMeasure = document.createElement("canvas").getContext("2d");

    function fitFilenames() {
        for (const name of content.querySelectorAll(".file-name")) {
            const [head, tail] = name.children;
            const prefix = head.dataset.prefix;
            const width = name.getBoundingClientRect().width - tail.getBoundingClientRect().width;
            filenameMeasure.font = getComputedStyle(head).font;
            if (filenameMeasure.measureText(prefix).width <= width) {
                head.textContent = prefix;
                continue;
            }

            const characters = Array.from(prefix);
            let low = 0;
            let high = characters.length;
            while (low < high) {
                const middle = Math.ceil((low + high) / 2);
                const candidate = characters.slice(0, middle).join("") + "...";
                if (filenameMeasure.measureText(candidate).width <= width) low = middle;
                else high = middle - 1;
            }
            head.textContent = characters.slice(0, low).join("") + "...";
        }
    }

    new ResizeObserver(fitFilenames).observe(content);

    function showBlog(returnTo) {
        setOpenPost();
        const view = createView("Blog");
        if (desktopData.posts.length === 0) {
            view.textContent = "No posts yet.";
            return;
        }

        const list = document.createElement("ul");
        list.className = "file-list";
        let previousFileButton;
        for (const post of desktopData.posts) {
            const row = document.createElement("li");
            const button = buttonWithLabel("");
            button.title = post.label;
            button.setAttribute("aria-label", `${post.label}, ${post.date}`);

            const name = document.createElement("span");
            name.className = "file-name";
            const head = document.createElement("span");
            const tail = document.createElement("span");
            const tailStart = Math.max(0, post.label.lastIndexOf(".") - 3);
            head.dataset.prefix = post.label.slice(0, tailStart);
            tail.textContent = post.label.slice(tailStart);
            name.append(head, tail);

            const date = document.createElement("time");
            date.dateTime = post.date;
            date.textContent = post.date;
            button.append(name, date);
            button.addEventListener("click", () => {
                setOpenPost(post);
                showDocument(post);
            });
            row.append(button);
            list.append(row);
            if (returnTo === post) previousFileButton = button;
        }
        view.append(list);
        fitFilenames();
        previousFileButton?.focus();
    }

    function showDocument(item, emptyMessage = "") {
        const view = createView(item.label);

        const article = document.createElement("article");
        article.className = "markdown";
        if (item.markdown.trim()) article.append(renderMarkdown(item.markdown, item.source));
        else article.textContent = emptyMessage;
        view.append(article);
    }

    function showImage(item) {
        const view = createView(item.label, "image-view");
        const image = document.createElement("img");
        image.alt = item.alt;
        image.addEventListener("error", () => {
            view.textContent = `Could not load ${item.label}.`;
        });
        image.src = item.src;
        view.append(image);
    }

    for (const item of items) {
        const icon = buttonWithLabel("");
        icon.className = "desktop-icon";
        icon.setAttribute("aria-pressed", "false");

        const glyph = document.createElement("span");
        glyph.className = `icon-glyph icon-${item.type}`;
        glyph.setAttribute("aria-hidden", "true");
        const label = document.createElement("span");
        label.className = "icon-label";
        label.textContent = item.label;
        icon.title = item.label;
        icon.append(glyph, label);

        icon.addEventListener("click", event => {
            if (event.pointerType === "touch") {
                if (touchTap?.icon === icon && event.timeStamp - touchTap.time < 500) {
                    touchTap = undefined;
                    openItem(item);
                } else {
                    touchTap = { icon, time: event.timeStamp };
                    selectIcon(icon);
                }
            } else {
                touchTap = undefined;
                if (event.detail !== 1) openItem(item);
                else selectIcon(icon);
            }
        });

        item.icon = icon;
        icons.append(icon);
    }

    document.addEventListener("click", event => {
        if (!event.target.closest(".desktop-icon, .screen")) {
            touchTap = undefined;
            selectIcon();
        }
    });

    windowAction.addEventListener("pointerleave", () => windowAction.classList.remove("hover-cleared"));

    windowAction.addEventListener("click", () => {
        if (openPost) {
            if (windowAction.matches(":hover")) windowAction.classList.add("hover-cleared");
            showBlog(openPost);
            return;
        }
        const opener = activeItem?.icon;
        closeWindow();
        opener?.focus({ preventScroll: true });
    });
})();
