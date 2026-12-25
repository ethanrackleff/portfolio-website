function mountBooks(host) {
    const books = desktopData.books;
    host.previousElementSibling.hidden = true;
    host.innerHTML = `<div class="bookcase" role="group" aria-label="Bookshelf"></div>
        <button class="book-preview" hidden>
            <span class="book-cover"><strong></strong><span class="book-print"></span><span class="book-author"></span></span>
        </button>`;
    const shelves = host.querySelector(".bookcase");
    const preview = host.querySelector(".book-preview");
    const trinkets = {
        fern: "Bloom the plant", mac: "Wink on the Macintosh", mug: "Steam the mug",
        mountain: "Change the light in the landscape", camera: "Flash the camera",
    };
    const marks = [
        "M7 0h2v3h2v2h2v2h3v2h-3v2h-2v2H9v3H7v-3H5v-2H3V9H0V7h3V5h2V3h2ZM7 6v1H6v2h1v1h2V9h1V7H9V6Z",
        "M6 0h4v4h2v2h4v4h-4v2h-2v4H6v-4H4v-2H0V6h4V4h2ZM7 3v4H3v2h4v4h2V9h4V7H9V3Z",
        "M0 0h7v7H0ZM2 2v3h3V2Zm7-2h7v7H9Zm2 2v3h3V2ZM0 9h7v7H0Zm2 2v3h3v-3Zm7-2h7v7H9Z",
    ];
    const mark = index => `<svg viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="${marks[index % marks.length]}"/></svg>`;
    let selected;
    function closeBook() {
        preview.hidden = true;
        shelves.inert = false;
        selected.focus({preventScroll:true});
    }
    preview.onclick = closeBook;
    preview.onkeydown = event => {
        if (event.key === "Escape") {
            event.stopPropagation();
            closeBook();
        }
    };

    function spine(book, index) {
        const button = document.createElement("button");
        button.className = "book-spine";
        button.dataset.binding = book.title.length > 24 ? 2 : index % 3;
        button.setAttribute("aria-label", [book.title, book.author].filter(Boolean).join(", "));
        button.innerHTML = `<span class="spine-title"></span>${mark(index)}`;
        button.firstElementChild.textContent = book.title;
        button.onclick = () => {
            selected = button;
            preview.dataset.binding = button.dataset.binding;
            preview.querySelector("strong").textContent = book.title;
            preview.querySelector(".book-author").textContent = book.author;
            preview.querySelector(".book-print").innerHTML = mark(index).repeat(3);
            preview.setAttribute("aria-label", "Close " + button.getAttribute("aria-label"));
            shelves.inert = true;
            preview.hidden = false;
            preview.focus({preventScroll:true});
        };
        return button;
    }
    function trinket(name) {
        const button = document.createElement("button");
        button.className = "shelf-object " + name;
        button.setAttribute("aria-label", trinkets[name]);
        button.setAttribute("aria-pressed", "false");
        button.innerHTML = shelfTrinket(name);
        button.onclick = () => button.setAttribute("aria-pressed", button.getAttribute("aria-pressed") !== "true");
        return button;
    }

    const objects = Object.fromEntries(Object.keys(trinkets).map(name => [name, trinket(name)]));
    const volumes = books.map(spine);
    let capacity;
    function arrange() {
        const width = shelves.clientWidth;
        const columns = width < 540 ? 2 : width < 740 ? 4 : Math.min(7, Math.floor(width / 145));
        if (capacity === columns) return;
        capacity = columns;
        const active = document.activeElement;
        shelves.replaceChildren();
        if (!volumes.length) {
            shelves.append("The shelf is empty.");
            return;
        }
        const compact = columns === 2;
        const rows = Math.ceil(volumes.length / columns);
        for (let i = 0; i < rows; i++) {
            const row = document.createElement("div");
            row.className = "book-row";
            const group = volumes.slice(i * columns, (i + 1) * columns);
            if (i === 0) row.append(objects.fern);
            row.append(...group.slice(0, 2));
            if (i === 0) row.append(objects.mac);
            const last = i === rows - 1;
            if (last && i === 0 && !compact) row.append(objects.mug);
            row.append(...group.slice(2));
            if (last && (!compact || i > 0)) {
                if (i > 0) row.prepend(objects.mug);
                const corner = document.createElement("div");
                corner.className = "shelf-corner";
                corner.append(objects.mountain, objects.camera);
                row.append(corner);
            }
            shelves.append(row);
        }
        if (shelves.contains(active)) active.focus({preventScroll:true});
    }
    const resize = new ResizeObserver(arrange);
    resize.observe(shelves);
    arrange();
    return () => resize.disconnect();
}
