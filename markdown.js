function renderMarkdown(markdown, source) {
    const site = new URL(".", document.baseURI);
    const documentUrl = new URL(source, site);
    const blocks = /^(?: {0,3}(?:#{1,6}\s|>|(?:`{3,}|~{3,})))|^\s*(?:[-+*]|\d+\.)\s+/;
    const listItem = /^\s*([-+*]|\d+\.)\s+(.*)$/;
    const inlineTokens = /(!?)\[([^\]\n]*)\]\((<[^>\n]+>|[^\s()]+)\)|(`+)([^`]+)\4|(\*\*|__)(.+?)\6|(\*|_)(.+?)\8/g;

    function safeUrl(value, isImage) {
        const target = value.replace(/^<|>$/g, "");
        if (/[\\\u0000-\u001f\u007f]/.test(target)) return null;

        try {
            const url = new URL(target, documentUrl);
            if (url.protocol === "https:" || url.protocol === "http:") return url.href;
            if (!isImage && url.protocol === "mailto:") return url.href;
            if (url.protocol === "file:" && site.protocol === "file:" &&
                !/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(target) && url.href.startsWith(site.href)) {
                return url.href;
            }
        } catch {
            return null;
        }
        return null;
    }

    function appendInline(element, text, allowLinks = true) {
        let end = 0;
        for (const match of text.matchAll(inlineTokens)) {
            const [token, image, label, target, codeMarker, code, strongMarker, strong, , emphasis] = match;
            element.append(text.slice(end, match.index));
            end = match.index + token.length;

            if (target !== undefined) {
                const url = safeUrl(target, image === "!");
                if (!url || !allowLinks) {
                    element.append(token);
                } else if (image) {
                    const picture = document.createElement("img");
                    picture.alt = label;
                    picture.src = url;
                    element.append(picture);
                } else {
                    const link = document.createElement("a");
                    link.href = url;
                    appendInline(link, label, false);
                    element.append(link);
                }
            } else if (codeMarker) {
                const span = document.createElement("code");
                span.textContent = code;
                element.append(span);
            } else {
                const span = document.createElement(strongMarker ? "strong" : "em");
                appendInline(span, strong ?? emphasis, allowLinks);
                element.append(span);
            }
        }
        element.append(text.slice(end));
    }

    function renderBlocks(lines) {
        const fragment = document.createDocumentFragment();
        let index = 0;
        while (index < lines.length) {
            const line = lines[index++];
            if (!line.trim()) continue;

            const fence = line.match(/^ {0,3}(`{3,}|~{3,})/);
            const heading = line.match(/^ {0,3}(#{1,6})\s+(.*)$/);
            const item = line.match(listItem);

            if (fence) {
                const marker = fence[1];
                const closing = new RegExp(`^ {0,3}${marker[0]}{${marker.length},}\\s*$`);
                const codeLines = [];
                while (index < lines.length && !closing.test(lines[index])) codeLines.push(lines[index++]);
                if (index < lines.length) index++;
                const pre = document.createElement("pre");
                const code = document.createElement("code");
                code.textContent = codeLines.join("\n");
                pre.append(code);
                fragment.append(pre);
            } else if (heading) {
                const element = document.createElement(`h${heading[1].length}`);
                appendInline(element, heading[2].replace(/\s+#+\s*$/, ""));
                fragment.append(element);
            } else if (/^ {0,3}>/.test(line)) {
                const quoteLines = [line.replace(/^ {0,3}> ?/, "")];
                while (index < lines.length && /^ {0,3}>/.test(lines[index])) {
                    quoteLines.push(lines[index++].replace(/^ {0,3}> ?/, ""));
                }
                const quote = document.createElement("blockquote");
                quote.append(renderBlocks(quoteLines));
                fragment.append(quote);
            } else if (item) {
                const ordered = item[1].endsWith(".");
                const list = document.createElement(ordered ? "ol" : "ul");
                if (ordered) list.start = Number.parseInt(item[1], 10);
                let next = item;
                while (next && next[1].endsWith(".") === ordered) {
                    const entry = document.createElement("li");
                    appendInline(entry, next[2]);
                    list.append(entry);
                    next = lines[index]?.match(listItem);
                    if (next && next[1].endsWith(".") === ordered) index++;
                }
                fragment.append(list);
            } else {
                const paragraphLines = [line.trim()];
                while (index < lines.length && lines[index].trim() && !blocks.test(lines[index])) {
                    paragraphLines.push(lines[index++].trim());
                }
                const paragraph = document.createElement("p");
                appendInline(paragraph, paragraphLines.join(" "));
                fragment.append(paragraph);
            }
        }
        return fragment;
    }

    return renderBlocks(markdown.replace(/\r\n?/g, "\n").split("\n"));
}
