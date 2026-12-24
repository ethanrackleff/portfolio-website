const portfolio = (() => {
    function describe(file) {
        const preview = renderMarkdown(file.markdown, file.source);
        const title = preview.querySelector("h1")?.textContent || file.label.replace(/\.md$/i, "");
        const summary = preview.querySelector("p")?.textContent || "";
        return { ...file, title, summary };
    }

    const posts = desktopData.posts.map(describe);
    const notes = [desktopData.gear, ...desktopData.notes].map(describe);
    const photos = desktopData.photos.map(photo => ({ ...photo, title: photo.alt, summary: photo.label }));
    const sections = Object.keys(resume).map(key => ({
        key, title: key[0].toUpperCase() + key.slice(1), summary: "",
    }));
    const pages = new Map([...posts, ...notes, ...photos, ...sections].map(page => [page.key, page]));

    function render(container, key) {
        const page = pages.get(key);
        if (!page) return false;
        const article = document.createElement("article");
        article.className = "reading";
        article.dataset.page = key;
        if (Object.hasOwn(resume, key)) {
            article.classList.add("resume");
            article.innerHTML = resume[key];
        } else if (page.src) {
            const img = new Image();
            img.src = page.src;
            img.alt = page.alt;
            article.append(img);
        } else {
            article.append(renderMarkdown(page.markdown, page.source));
        }
        if (!article.querySelector("h1")) {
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

    function run(command) {
        echo("$ " + command);
        if (command === "rm -rf .") burnDesktop();
        else if (command === "clear") log.replaceChildren();
        else if (command === "gear" || command === "bikes" || command === "routes") location.hash = command;
        else if (command === "help") {
            list("Type a command to explore my résumé:", [
                "help", "about", "experience", "projects", "skills", "clear", "theme", "activities", "interests", "gear", "bikes", "routes",
            ]);
        } else if (command === "blog") {
            if (!posts.length) echo("No posts yet.");
            for (const post of posts) echo(post.key + " — " + post.title);
        } else if (command === "theme" || command.startsWith("theme ")) theme(command.slice(5).trim());
        else if (command === "exit") document.querySelector("#close").click();
        else {
            const result = document.createElement("div");
            if (render(result, command)) log.append(result);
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
