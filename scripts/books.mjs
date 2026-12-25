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
        if (!book || Object.keys(book).length !== 2 || !Object.hasOwn(book, "title") ||
            !Object.hasOwn(book, "author") || !book.title || !publicText(book.title) || !publicText(book.author)) {
            throw Error("Books must contain only a plain title and author");
        }
    }
    return books;
}

export function booksFromRows(input) {
    if (input?.has_more !== false || input.next_cursor || input.truncated || !Array.isArray(input.results)) {
        throw Error("Include all Books result pages before syncing");
    }
    const books = [];
    for (const row of input.results) {
        if (row?.Stage === "Draft") continue;
        books.push({ title: plain(row?.Book), author: plain(row.Author ?? "") });
    }
    return validateBooks(books).sort((a, b) =>
        a.title.localeCompare(b.title, "en") || a.author.localeCompare(b.author, "en"));
}
