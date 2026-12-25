function mountBooks(host) {
    const books = desktopData.books;
    const bar = host.previousElementSibling;
    bar.innerHTML = `<div class="shelf-search">
            <h2></h2><input type="search" placeholder="Title or author" aria-label="Search books">
        </div>
        <a class="back" href="#books">← Bookshelf</a>
        <div class="page-turns"><button aria-label="Previous page">←</button>
            <output aria-live="polite"></output><button aria-label="Next page">→</button></div>`;
    const search = bar.querySelector(".shelf-search");
    const input = search.querySelector("input");
    const back = bar.querySelector(".back");
    const turns = bar.querySelector(".page-turns");
    host.innerHTML = `<div class="bookcase" role="group" aria-label="Bookshelf"></div>
        <section class="book-preview" aria-label="Book reader" hidden></section>`;
    const shelves = host.querySelector(".bookcase");
    const preview = host.querySelector(".book-preview");
    const trinkets = {
        vase:"Bloom the wildflowers", fox:"Put the wooden fox to sleep", rocks:"Grow a sprout on the stones",
        clock:"Chime the mantel clock", bear:"Let the wooden bear catch a fish", lantern:"Light the oil lantern",
    };
    const marks = [
        "M7 0h2v3h2v2h2v2h3v2h-3v2h-2v2H9v3H7v-3H5v-2H3V9H0V7h3V5h2V3h2ZM7 6v1H6v2h1v1h2V9h1V7H9V6Z",
        "M6 0h4v4h2v2h4v4h-4v2h-2v4H6v-4H4v-2H0V6h4V4h2ZM7 3v4H3v2h4v4h2V9h4V7H9V3Z",
        "M0 0h7v7H0ZM2 2v3h3V2Zm7-2h7v7H9Zm2 2v3h3V2ZM0 9h7v7H0Zm2 2v3h3v-3Zm7-2h7v7H9Z",
    ];
    const mark = index => `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="${marks[index % marks.length]}"/></svg>`;
    let selected, reader;
    function toolbar() {
        search.hidden = !!selected || books.length < 10;
        back.hidden = !selected;
        turns.hidden = !selected;
        bar.hidden = search.hidden && back.hidden;
    }

    function closeBook() {
        reader?.destroy();
        reader = null;
        preview.hidden = true;
        preview.replaceChildren();
        shelves.inert = false;
        const button = selected;
        selected = null;
        toolbar();
        button.focus({preventScroll:true});
        button.scrollIntoView({block:"nearest"});
    }

    function openBook(book, button) {
        selected = button;
        shelves.inert = true;
        preview.hidden = false;
        toolbar();
        reader = openReader(preview, turns, book);
        back.focus({preventScroll:true});
    }

    function spine(book, index) {
        const button = document.createElement("button");
        button.className = "book-spine";
        button.dataset.binding = book.title.length > 24 ? 2 : [0, 2, 1, 3, 4][index % 5];
        if (book.title.length <= 6) button.classList.add("short-title");
        button.setAttribute("aria-label", [book.title, book.author].filter(Boolean).join(", "));
        button.innerHTML = `<span class="spine-title"></span>${mark(index)}`;
        button.firstElementChild.textContent = book.title;
        if (book.pages?.length) {
            button.insertAdjacentHTML("beforeend", '<span class="bookmark"></span>');
            button.setAttribute("aria-description", "Open quotes and notes");
        }
        button.onclick = () => openBook(book, button);
        return button;
    }
    function trinket(name) {
        const button = document.createElement("button");
        button.className = "shelf-object shelf-" + name;
        button.setAttribute("aria-label", trinkets[name]);
        button.setAttribute("aria-pressed", "false");
        button.innerHTML = shelfTrinket(name);
        button.onclick = () => button.setAttribute("aria-pressed", button.getAttribute("aria-pressed") !== "true");
        return button;
    }

    const ornaments = Object.keys(trinkets).map(trinket);
    const volumes = books.map(spine);
    const capacity = width => width < 335 ? 2 : Math.min(8, Math.max(3, Math.floor((width - 110) / 97)));
    let columns;
    function arrange() {
        const width = shelves.clientWidth;
        columns = capacity(width);
        const term = input.value.trim().toLowerCase();
        const visible = volumes.filter((_, i) => (books[i].title + " " + books[i].author).toLowerCase().includes(term));
        const active = document.activeElement;
        shelves.replaceChildren();
        search.querySelector("h2").textContent = visible.length + (visible.length === 1 ? " book" : " books");
        if (!visible.length) {
            shelves.textContent = books.length ? "No matching books." : "The shelf is empty.";
            return;
        }
        const rows = Math.max(visible.length >= 4 ? 2 : 1, Math.ceil(visible.length / columns));
        for (let i = 0; i < rows; i++) {
            const row = document.createElement("div");
            row.className = "book-row";
            const start = Math.ceil(i * visible.length / rows);
            const group = visible.slice(start, Math.ceil((i + 1) * visible.length / rows));
            const split = Math.ceil(group.length / 2);
            const decor = ornaments.slice(Math.ceil(i * ornaments.length / rows), Math.ceil((i + 1) * ornaments.length / rows));
            const [left, middle, right] = decor.slice(0, columns === 2 ? 2 : 3);
            if (left) row.append(left);
            row.append(...group.slice(0, split));
            if (middle) row.append(middle);
            row.append(...group.slice(split));
            if (right) row.append(right);
            shelves.append(row);
        }
        if (shelves.contains(active)) active.focus({preventScroll:true});
    }

    back.onclick = event => { event.preventDefault(); closeBook(); };
    input.oninput = () => { arrange(); shelves.scrollTop = 0; };
    function keydown(event) {
        if (!selected || event.altKey || event.metaKey || event.ctrlKey ||
            document.querySelector("dialog[open], .menus details[open]")) return;
        if (event.key === "Escape") closeBook();
        else if (reader && ["ArrowLeft","ArrowRight"].includes(event.key)) reader.turn(event.key === "ArrowLeft" ? -1 : 1);
        else return;
        event.preventDefault();
        event.stopPropagation();
    }
    document.addEventListener("keydown", keydown, true);
    const resize = new ResizeObserver(() => {
        const width = shelves.clientWidth;
        if (columns !== capacity(width)) arrange();
    });
    toolbar();
    resize.observe(shelves);
    arrange();
    return () => {
        document.removeEventListener("keydown", keydown, true);
        reader?.destroy();
        resize.disconnect();
    };
}
