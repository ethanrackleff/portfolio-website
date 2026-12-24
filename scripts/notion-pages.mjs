import { createHash } from "node:crypto";
import { slug } from "./site-records.mjs";

export const digest = data => createHash("sha256").update(JSON.stringify(data)).digest("hex").slice(0, 24);
export const recordKey = item => item.section + "/" + item.key;

function pageId(url) {
    const id = url?.split("?")[0].replaceAll("-", "").match(/[0-9a-f]{32}$/i)?.[0];
    if (!id) throw Error("Expected the original Notion page URL or ID");
    return digest(id.toLowerCase());
}

export function pending(input, state) {
    if (input.has_more) throw Error("Include all result pages before comparing the index");
    const previous = new Map(Object.values(state).map(item => [item.page, item.edited]));
    const rows = input.results ?? input;
    if (!Array.isArray(rows)) throw Error("Expected query results");
    return rows.filter(row => row.Stage !== "Draft" && (!row.Edited || previous.get(pageId(row.url)) !== row.Edited))
        .map(({Section,Name,url}) => ({Section,Name,url}));
}

function markdown(text) {
    const result = text.trim().replace(/\r\n/g, "\n")
        .replaceAll(/<\/?b>/g, "**").replaceAll(/<\/?i>/g, "*").replaceAll(/<\/?code>/g, "`")
        .replaceAll(/<p\s*\/>/g, "").replaceAll(/<\/?p>\n?/g, "").replaceAll("\\$", "$")
        .replaceAll(/\n{3,}/g, "\n\n").trim();
    if (/<\/?(?:mention|database|page|file|image|column|unknown|span|table|callout|synced_block|attachment|video|audio|date|toggle|bookmark|embed|pdf)\b|notion-file-block:|https?:\/\/[^\s)]*[?&]X-Amz-Signature=/i.test(result)) {
        throw Error("Unsupported Notion block or private asset. Convert it to site Markdown first.");
    }
    return result;
}

export function fromPage(page, state) {
    if (!page.text) throw Error("Pass the parsed Notion fetch response, including its text");
    const properties = page.text.match(/<properties>\s*([\s\S]*?)\s*<\/properties>/)?.[1];
    if (!properties) throw Error("Missing Notion properties");
    const p = JSON.parse(properties);
    if (p.Stage === "Draft") return null;
    const raw = page.text.match(/<content>\n([\s\S]*?)\n<\/content>/)?.[1];
    if (raw == null || page.truncated || page.unknown_block_count || page.unknown_block_ids?.length) {
        throw Error("Incomplete page or unsupported blocks in " + p.Name);
    }
    const id = pageId(p.url);
    if (page.id && pageId(page.id) !== id) throw Error("Mismatched Notion page ID");
    const saved = Object.keys(state).find(key => state[key].page === id);
    const item = {
        section: p.Section, key: p.Key?.trim() || saved?.split("/")[1] || slug(p.Name),
        title: p.Name.trim(), label: (p.Label || "").trim(), link: (p.Link || "").trim(),
        date: p["date:Published:start"] || "", body: markdown(raw),
    };
    const key = recordKey(item);
    if (saved && saved !== key) throw Error("Section or Key changed for " + saved + ". Review the move manually.");
    if (state[key] && state[key].page !== id) throw Error("Duplicate Notion identity: " + key);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(item.key) || item.key.length > 90 || !item.title || /[\n\r\0]/.test(item.title + item.label)) {
        throw Error("Invalid key, name or label: " + key);
    }
    if (!item.body) throw Error("Empty page body: " + key);
    if (!p.Edited) throw Error("Missing Edited timestamp: " + key);
    const reference = ["Bikes","Gear"].includes(item.section) ? item.link : "";
    if (reference) item.link = "";
    const notes = (p["Render notes"] || "").trim();
    const review = reference || notes ? digest([reference, notes]) : undefined;
    return { item, page:id, edited:p.Edited, review };
}

export function fingerprint(item) {
    const { section, key, title, label = "", link = "", date = "", body } = item;
    return digest([section,key,title,label,link,date,body]);
}
