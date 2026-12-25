const portfolio = (() => {
    function describe(file) {
        const doc = renderMarkdown(file.markdown, file.source);
        const title = doc.querySelector("h1")?.textContent || file.label.replace(/\.md$/i, "");
        const summary = doc.querySelector("p")?.textContent || "";
        return { ...file, title, summary };
    }

    const posts = desktopData.posts.map(describe);
    const notes = desktopData.notes.map(describe);
    const photos = desktopData.photos.map(photo => ({ ...photo, title: photo.alt, summary: photo.label }));
    const sections = Object.keys(resume).map(key => ({
        key, title: key[0].toUpperCase() + key.slice(1), summary: "",
    }));
    const pages = new Map([...posts, ...notes, ...photos, ...sections].map(page => [page.key, page]));

    const preview = document.querySelector("#build-preview");
    function showImage(item, index) {
        const image = preview.querySelector("img");
        const [previous, next] = preview.querySelectorAll(".preview-controls button");
        const count = item.images.length;
        previous.hidden = next.hidden = count === 1;
        preview.querySelector("h2").textContent = item.name;
        function change(step) {
            index = (index + step + count) % count;
            const [file, caption] = item.images[index];
            image.src = "illustrations/builds/" + file;
            image.alt = caption;
            preview.querySelector("span").textContent = count === 1 ? caption : (index + 1) + " / " + count + " · " + caption;
        }
        previous.onclick = () => change(-1);
        next.onclick = () => change(1);
        preview.onkeydown = event => {
            if (event.key === "ArrowLeft") change(-1);
            if (event.key === "ArrowRight") change(1);
        };
        change(0);
        preview.showModal();
    }
    preview.onclick = event => {
        if (event.target === preview) preview.close();
    };
    window.addEventListener("hashchange", () => preview.close());

    function buildImages(item, terminal) {
        if (!item.images) return "";
        const links = item.images.map(([file, caption]) => {
            const src = "illustrations/builds/" + file;
            if (terminal) return `<a href="${src}">${caption} ↗</a>`;
            return `<button type="button" aria-haspopup="dialog" aria-label="Enlarge image · ${caption}">
                <img src="${src}" alt="${caption}" loading="lazy">
            </button>`;
        });
        return terminal ? `<li>${links.join(" · ")}</li>` : `<div class="build-images">${links.join("")}</div>`;
    }

    function renderWork(article, key, terminal) {
        const projects = key === "projects";
        const heading = projects ? "Projects" : "Experience";
        const github = '<a class="work-link" href="https://github.com/ethanrackleff">Github Profile ↗</a>';
        const toggle = '<button class="work-all">Show all notes</button>';
        const noteLabel = projects ? "Build notes" : "Work notes";
        const items = resume[key].map((item, i) => {
            const access = item.private ? " (private)" : "";
            const title = item.url ? `<a href="${item.url}">${item.name}${access} ↗</a>` : item.name;
            const date = item.date ? `<span class="work-date">${item.date}</span>` : "";
            const notes = item.notes.map(note => `<li>${note}</li>`).join("");
            if (terminal) {
                const job = item.role ? `${item.role} at ` : "";
                return `<li><strong>${job}${title}</strong> ${date}<ul><li>${item.story}</li>${notes}${buildImages(item, true)}</ul></li>`;
            }
            const picture = projects
                ? `<img src="illustrations/${item.art}.svg" alt="" width="32" height="32">`
                : `<svg aria-hidden="true"><use href="#work-${item.icon}"/></svg>`;
            const repo = projects && item.url
                ? `<a class="work-link" href="${item.url}" aria-label="${item.name} on GitHub${access}">GitHub${access} ↗</a>` : "";
            return `<section class="work-item">
                ${picture}
                <div class="work-copy">
                    <div class="work-heading"><h2>${projects ? item.name : title}</h2>${date}</div>
                    ${item.role ? `<div class="work-role">${item.role}</div>` : ""}
                    <p>${item.story}</p>
                    <div class="work-actions">
                        <button aria-expanded="false" aria-controls="${key}-notes-${i}" aria-label="${noteLabel} for ${item.name}">${noteLabel}</button>
                        ${repo}
                    </div>
                    <div id="${key}-notes-${i}" hidden>
                        <ul>${notes}</ul>
                        ${buildImages(item, false)}
                    </div>
                </div>
            </section>`;
        }).join("");
        if (terminal) {
            article.innerHTML = `<h1>${heading}</h1>${projects ? github : ""}<ul>${items}</ul>`;
        } else {
            article.classList.add("work");
            const count = resume[key].length;
            const kind = projects ? "project" : "role";
            article.innerHTML = `<header class="app-toolbar"><h2>${count} ${kind}${count === 1 ? "" : "s"}</h2>${projects ? github : ""}${toggle}</header>${items}`;
            article.querySelectorAll(".work-item").forEach((section, i) => {
                section.querySelectorAll(".build-images button").forEach((button, j) => {
                    button.onclick = () => showImage(resume[key][i], j);
                });
            });
            const options = [...article.querySelectorAll(".work-actions button")];
            const all = article.querySelector(".work-all");
            function expand(button, open) {
                button.setAttribute("aria-expanded", String(open));
                article.querySelector("#" + button.getAttribute("aria-controls")).hidden = !open;
            }
            function allOpen() {
                return options.every(button => button.getAttribute("aria-expanded") === "true");
            }
            article.addEventListener("click", event => {
                const button = event.target.closest(".work-actions button, .work-all");
                if (!button) return;
                if (button === all) {
                    const open = !allOpen();
                    for (const option of options) expand(option, open);
                } else expand(button, button.getAttribute("aria-expanded") !== "true");
                all.textContent = allOpen() ? "Hide all notes" : "Show all notes";
            });
        }
        for (const link of article.querySelectorAll("a")) {
            link.target = "_blank";
            link.rel = "noreferrer";
        }
    }

    function render(container, key, inTerminal = false) {
        const page = pages.get(key);
        if (!page) return false;
        const article = document.createElement("article");
        article.className = "reading";
        article.dataset.page = key;
        if (key === "projects" || key === "experience") {
            renderWork(article, key, inTerminal);
        } else if (page.src) {
            const img = new Image();
            img.src = page.src;
            img.alt = page.alt;
            article.append(img);
        } else {
            article.append(renderMarkdown(page.markdown, page.source));
            if (page.date) {
                for (const heading of [...article.querySelectorAll("h1")].slice(1)) {
                    const section = document.createElement("h2");
                    section.append(...heading.childNodes);
                    heading.replaceWith(section);
                }
            }
        }
        if (!article.classList.contains("work") && !article.querySelector("h1")) {
            const title = document.createElement("h1");
            title.textContent = page.title;
            article.prepend(title);
        }
        if (page.date) {
            const date = document.createElement("time");
            date.dateTime = page.date;
            date.textContent = new Date(page.date).toLocaleDateString("en-US", {
                timeZone: "UTC", month: "long", day: "numeric", year: "numeric",
            });
            article.prepend(date);
        }
        container.replaceChildren(article);
        return true;
    }

    const terminal = document.querySelector(".terminal");
    const log = terminal.querySelector('[role="log"]');
    const input = terminal.querySelector("input");
    let historyIndex = 0;
    const commands = [];

    function echo(text) {
        const line = document.createElement("div");
        line.textContent = text;
        log.append(line);
    }

    function list(heading, items) {
        echo(heading);
        const ul = document.createElement("ul");
        for (const item of items) {
            const li = document.createElement("li");
            li.textContent = item;
            ul.append(li);
        }
        log.append(ul);
    }

    function theme(operation) {
        if (!operation) echo("theme: no operation specified (type theme help for help)");
        else if (operation === "help") {
            echo("usage: theme <operation> [...]");
            list("operations:", ["theme help", "theme set [options]", "theme list"]);
        } else if (operation === "list") list("These are the available themes:", settings.themes);
        else if (operation === "set") echo("theme set: no given theme (type theme list to see available themes)");
        else if (operation.startsWith("set ")) {
            const name = operation.slice(4).trim();
            if (!settings.setTheme(name)) echo(`theme set: ${name} not a valid theme (type theme list to see available themes)`);
        } else echo(`theme: ${operation} not valid (type theme help for help)`);
    }

    const definitions = new Map(desktopData.commands.map(item => [item.name, item]));
    const custom = desktopData.commands.filter(item => !item.builtin).map(item => item.name);

    const applications = ["books", "bike", "routes", "gear"];

    function run(command) {
        echo("$ " + command);
        if (command === "bikes" || command === "help bikes") command = command.slice(0, -1);
        if (command === "rm -rf .") burnDesktop();
        else if (command === "clear") log.replaceChildren();
        else if (applications.includes(command)) location.hash = command;
        else if (command === "help") {
            list("Portfolio", ["blog", ...sections.map(item => item.key), "notes"]);
            list("Notes", notes.map(note => note.key));
            list("Applications", applications);
            list("Terminal", ["help", "clear", "theme", "exit", ...custom]);
        } else if (command.startsWith("help ") || custom.includes(command)) {
            const name = command.replace(/^help /, "").trim();
            const item = definitions.get(name);
            if (!item) return echo(name + ": command not found");
            const response = document.createElement("article");
            response.className = "reading";
            response.append(renderMarkdown(item.body, "content/commands.json"));
            log.append(response);
        } else if (command === "notes") {
            list("Notes", notes.map(note => note.title + ".md"));
        } else if (command === "blog") {
            if (!posts.length) echo("No posts yet.");
            for (const post of posts) echo(post.key + " — " + post.title);
        } else if (command === "theme" || command.startsWith("theme ")) theme(command.slice(5).trim());
        else if (command === "exit") document.querySelector("#close").click();
        else {
            const result = document.createElement("div");
            const name = command.toLowerCase().replace(/\.md$/, "");
            const key = notes.find(note => note.key === name)?.key ?? command;
            if (render(result, key, true)) log.append(result);
            else echo(command + ": command not found");
        }
    }

    terminal.querySelector("form").addEventListener("submit", event => {
        event.preventDefault();
        const command = input.value.trim();
        if (!command) return;
        run(command);
        historyIndex = commands.push(command);
        input.value = "";
        input.scrollIntoView({ block: "nearest" });
    });
    input.addEventListener("keydown", event => {
        if (!["ArrowUp", "ArrowDown"].includes(event.key)) return;
        event.preventDefault();
        const step = event.key === "ArrowUp" ? -1 : 1;
        historyIndex = Math.min(commands.length, Math.max(0, historyIndex + step));
        input.value = commands[historyIndex] || "";
    });
    terminal.addEventListener("click", event => {
        if (!event.target.closest("a,button") && getSelection().isCollapsed) input.focus();
    });

    return { posts, notes, photos, sections, render };
})();
