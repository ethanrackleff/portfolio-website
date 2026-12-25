const entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function plain(value) {
    if (typeof value !== "string") throw Error("Expected text in the Books database");
    return value.replace(/<\/?(?:b|i|u|s|code|p)>|<span color="[^"]*">|<\/span>/gi, "")
        .replace(/\[([^\]]+)\]\(https?:\/\/[^)\s]+\)/gi, "$1")
        .replace(/&(amp|lt|gt|quot|apos|nbsp|#\d+|#x[\da-fA-F]+);/g, (_, name) => {
            if (name in entities) return entities[name];
            return String.fromCodePoint(name.startsWith("#x") ? parseInt(name.slice(2), 16) : Number(name.slice(1)));
        })
        .normalize("NFC").replace(/\s+/g, " ").trim();
}

function publicText(value) {
    return typeof value === "string" && value === plain(value) &&
        !/[<>\p{Cc}]|:\/\/|\b(?:www\.|notion\.so\b|notion\.com\b|mailto:|notion-file-block:)/iu.test(value) &&
        !/\b[\da-f]{8}-?(?:[\da-f]{4}-?){3}[\da-f]{12}\b/i.test(value);
}

export function validateBooks(books) {
    if (!Array.isArray(books)) throw Error("Expected a bookshelf array");
    for (const book of books) {
        if (!book || Object.keys(book).some(k => !["title","author","pages"].includes(k)) ||
            !book.title || !publicText(book.title) || !publicText(book.author)) {
            throw Error("Expected a plain book title and author with optional pages");
        }
        if (!Object.hasOwn(book, "pages")) continue;
        if (!Array.isArray(book.pages) || !book.pages.length) throw Error("Omit pages for empty books");
        for (const page of book.pages) {
            if (!page || Object.keys(page).some(k => !["kind","text","source"].includes(k)) ||
                !["quote","note"].includes(page.kind) || !page.text || !publicText(page.text) ||
                (Object.hasOwn(page, "source") && (typeof page.source !== "string" || !/^\d+(?:–\d+)?$/.test(page.source)))) {
                throw Error("Expected a plain quote or note with an optional printed page number");
            }
        }
    }
    return books;
}

function isInterviewPrep(value) {
    if (value === null) return false;
    const topics = typeof value === "string" ? JSON.parse(value) : value;
    if (!Array.isArray(topics)) throw Error("Expected the Topic / Category list for every book");
    return topics.some(topic => plain(typeof topic === "string" ? topic : topic?.name).toLowerCase() === "interview prep");
}

function bookPages({url,page}) {
    const pageId = value => value?.split(/[?#]/)[0].replace(/\/$/, "").replaceAll("-", "").toLowerCase().match(/[0-9a-f]{32}$/)?.[0];
    const id = pageId(url);
    if (!id || id !== pageId(page?.id) || (page.url && id !== pageId(page.url))) throw Error("Missing or mismatched book page");
    if (typeof page.text !== "string" || page.truncated || page.has_more || page.next_cursor ||
        page.unknown_block_count || page.unknown_block_ids?.length) throw Error("Incomplete book page or unsupported blocks");
    const properties = page.text.match(/<properties>\s*(\{[\s\S]*?\})\s*<\/properties>/)?.[1];
    if (properties) {
        const fields = JSON.parse(properties);
        if (fields.Stage === "Draft" || isInterviewPrep(fields["Topic / Category"] ?? null)) {
            throw Error("Book eligibility changed during sync. Query the library again.");
        }
    }
    const content = page.text.split("</properties>").at(-1).split("</page>", 1)[0];
    const blocks = [...content.matchAll(/<(content|blank-page)>([\s\S]*?)<\/\1>/g)];
    if (blocks.length !== 1) throw Error("Missing or ambiguous book page content");
    const [,type,body] = blocks[0];
    if (type === "blank-page") return [];
    if (/!\[[^\]]*\]\(/.test(body)) throw Error("Unsupported book page image");
    const pages = [];
    for (let line of body.split("\n")) {
        line = line.trim();
        const quote = line.startsWith(">");
        let text = plain(line.replace(/^>\s*/, "").replace(/<p\s*\/>/g, ""));
        if (!text || /^#{1,6} (?:quotes|notes|highlights)$/i.test(text)) continue;
        const source = text.match(/^[—–-]?\s*(?:pp?\.?|pages?)\s*(\d+)(?:\s*[-–—]\s*(\d+))?$/i);
        if (source) {
            if (!pages.length || pages.at(-1).source) throw Error("Unattached book page number");
            pages.at(-1).source = source[1] + (source[2] ? "–" + source[2] : "");
            continue;
        }
        if (quote) text = text.replace(/^“(.+)”$|^"(.+)"$/, "$1$2");
        pages.push({kind:quote ? "quote" : "note", text});
    }
    return pages;
}

export function booksFromRows(input) {
    if (input?.has_more !== false || input.next_cursor || input.truncated || !Array.isArray(input.results)) {
        throw Error("Include all Books result pages before syncing");
    }
    const books = [];
    for (const row of input.results) {
        if (row?.Stage === "Draft" || isInterviewPrep(row?.["Topic / Category"])) continue;
        const book = { title: plain(row.Book), author: plain(row.Author ?? "") };
        const pages = bookPages(row);
        if (pages.length) book.pages = pages;
        books.push(book);
    }
    return validateBooks(books).sort((a, b) =>
        a.title.localeCompare(b.title, "en") || a.author.localeCompare(b.author, "en"));
}
