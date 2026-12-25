import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDesktop } from "./sync-desktop.mjs";
import { read, readSite, root, slug } from "./site-records.mjs";
import { fingerprint, fromBookshelf, fromPage, pending, recordKey } from "./notion-pages.mjs";
import { updateWork } from "./work-records.mjs";
import bikeMounts from "../bike.js";

const ledger = ".agents/skills/portfolio-sync/state.json";
const pretty = value => JSON.stringify(value, null, 2) + "\n";
const formatState = state => "{\n" + Object.keys(state).sort().map(key =>
    "  " + JSON.stringify(key) + ": " + JSON.stringify(state[key])).join(",\n") + "\n}\n";

function putRecord(row, files, decision) {
    const {section, key, title, label, body, date} = row;
    const load = path => files.get(path) ?? read(path);
    const data = path => JSON.parse(load(path));
    const save = (path, value) => files.set(path, pretty(value));
    if (section === "Blog" || section === "Notes") {
        const catalog = data("content/desktop.json");
        const post = section === "Blog";
        const names = post ? catalog.posts.map(p => p.file) : catalog.notes;
        const index = names.findIndex(name => slug(name.split("/").pop().slice(0,-3)) === key);
        const path = (post ? "posts/" : "") + key + ".md";
        if (index === -1) {
            if (existsSync(resolve(root,"content",path))) throw Error("File already exists outside the catalog: " + path);
            if (post) catalog.posts.push({ file:path, date });
            else catalog.notes.push(path);
            save("content/desktop.json", catalog);
        } else if (post && date !== catalog.posts[index].date) {
            catalog.posts[index].date = date;
            save("content/desktop.json", catalog);
        }
        if (post && !date) throw Error("Add a Published date to " + title);
        files.set("content/" + (names[index] ?? path), "# " + title + "\n\n" + body + "\n");
    } else if (section === "Applications" && key === "books") {
        save("content/books.json", JSON.parse(body));
    } else if (section === "Gear") {
        const devices = data("content/gear.json");
        const path = "content/" + data("content/desktop.json").gear;
        const parts = load(path).split(/^### /m);
        const index = devices.findIndex(d => d.key === key);
        if (!label || /^ {0,3}#{1,3}\s/m.test(body)) throw Error("Use a Gear label and no level 1–3 headings in " + title);
        const model = decision.model || devices[index]?.model;
        if (!model) throw Error("Use $render-gear and supply its model ID for " + key);
        const position = index < 0 ? devices.length : index;
        const device = {key, title, model};
        if (JSON.stringify(devices[position]) !== JSON.stringify(device)) {
            devices[position] = device;
            save("content/gear.json", devices);
        }
        if (index < 0) parts[parts.length-1] = parts.at(-1).trimEnd() + "\n\n";
        parts[position+1] = label + "\n\n" + body + (position+1 === devices.length ? "\n" : "\n\n");
        files.set(path, parts.join("### "));
    } else if (section === "Bike") {
        if (!Object.hasOwn(bikeMounts, key)) throw Error("Use $render-bike-part to add a mount for " + key);
        const list = data("content/bike-parts.json");
        const i = list.findIndex(d => d.key === key);
        list[i < 0 ? list.length : i] = {key, name:label, title, copy:body};
        save("content/bike-parts.json", list);
    } else if (section === "Terminal") {
        const commands = data("content/commands.json");
        const match = commands.find(c => slug(c.name) === key);
        if (match && match.name !== title || !match && key !== title) throw Error("Command names must match their key and cannot be renamed in place: " + key);
        if (match) match.body = body;
        else commands.push({ name:title, body });
        save("content/commands.json", commands);
    } else if (section === "Projects" || section === "Experience") {
        files.set("script.js", updateWork(load("script.js"), [row]));
    } else {
        throw Error("Update the matching map or wallpaper code first, then rerun: " + recordKey(row));
    }
}

export async function plan(batch, previous, decisions = {}) {
    const pages = Array.isArray(batch) ? batch : batch?.pages;
    if (!Array.isArray(pages)) throw Error("Expected an array of Notion fetch responses");
    const incomingRows = pages.map(page => () => fromPage(page, previous));
    if (Object.hasOwn(batch, "bookshelf")) incomingRows.push(() => fromBookshelf(batch.bookshelf, previous));
    const state = { ...previous };
    const files = new Map(), changed = [], seen = new Set();
    const site = new Map(readSite().map(row => [recordKey(row), fingerprint(row)]));
    const errors = [];
    for (const parse of incomingRows) {
        try {
            const incoming = parse();
            if (!incoming) continue;
            const { item, review, edited, page:id, source } = incoming;
            const key = recordKey(item);
            if (seen.has(key)) throw Error("Duplicate row " + key);
            seen.add(key);
            const saved = previous[key], local = site.get(key);
            const decision = decisions[key] ?? {};
            const published = item.section === "Blog" && !item.date ? decision.published || saved?.published : undefined;
            if (published) item.date = published;
            const target = fingerprint(item);
            if (review && saved?.review !== review && !decision.reviewed) {
                throw Error("Review the new reference or render notes for " + key);
            }
            if (local !== target) {
                if (saved ? saved.content !== local : local !== undefined) {
                    throw Error("Local edits or key collision in " + key + ". Reconcile the two versions first.");
                }
                putRecord(item, files, decision);
                changed.push(key);
            }
            state[key] = {page:id, edited, content:target, review, published, source};
        } catch (error) { errors.push(error.message); }
    }
    if (errors.length) throw Error(errors.join("\n"));
    if (changed.length) {
        const bundle = await buildDesktop(files);
        const after = new Map(readSite(path => files.get(path) ?? read(path)).map(row => [recordKey(row), fingerprint(row)]));
        for (const key of changed) {
            if (after.get(key) !== state[key].content) throw Error("Unsupported fields or formatting in " + key);
        }
        if (bundle !== read("content/desktop-data.js")) files.set("content/desktop-data.js", bundle);
    }
    if (formatState(previous) !== formatState(state)) files.set(ledger, formatState(state));
    return {changed, files};
}

async function main([mode, path, decisions]) {
    if (!["pending","plan","apply"].includes(mode) || !path) throw Error("Usage: node scripts/notion-sync.mjs pending|plan|apply input.json [renderer-decisions.json]");
    const input = file => JSON.parse(readFileSync(file, "utf8"));
    const state = input(resolve(root,ledger));
    const batch = input(path);
    if (mode === "pending") {
        console.log(pretty(pending(batch, state)));
        return;
    }
    const { changed, files } = await plan(batch, state, decisions ? input(decisions) : {});
    console.log(pretty({mode, changed, files:[...files.keys()]}));
    if (mode === "apply") {
        for (const [path, content] of files) writeFileSync(resolve(root, path), content);
    }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main(process.argv.slice(2)).catch(error => {
        console.error(error.message);
        process.exitCode = 1;
    });
}
