import { execFileSync } from "node:child_process";
import { readFile, stat, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import bikeMounts from "../bike.js";
import { validateBooks } from "./books.mjs";
import validateGear from "../gear.js";

const contentDir = fileURLToPath(new URL("../content/", import.meta.url));

function assetPath(value, extension) {
    if (typeof value !== "string" || !extension.test(value)) {
        throw new Error(`Invalid content path: ${value}`);
    }

    const parts = value.split("/");
    if (parts.some(part => !part || part === "." || part === ".." || /[\\:\u0000-\u001f]/.test(part))) {
        throw new Error(`Expected a path inside content/: ${value}`);
    }

    return {
        disk: resolve(contentDir, ...parts),
        url: `content/${parts.map(encodeURIComponent).join("/")}`,
        filename: parts.at(-1),
    };
}

async function readDocument(path, load) {
    const source = assetPath(path, /\.md$/i);
    return {
        label: source.filename,
        source: source.url,
        markdown: await load(path),
    };
}

async function readNote(path, load, changed) {
    const note = await readDocument(path, load);
    if (changed) return { ...note, edited: new Intl.DateTimeFormat("sv-SE").format(new Date()) };
    const git = args => execFileSync("git", [...args, "--", path], {
        cwd: contentDir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    let edited;
    try {
        git(["diff", "--quiet", "HEAD"]);
        edited = git(["log", "-1", "--format=%as"]);
    } catch {}
    if (!edited) {
        const { mtime } = await stat(resolve(contentDir, path));
        edited = new Intl.DateTimeFormat("sv-SE").format(mtime);
    }
    return { ...note, edited };
}

function publicationDate(date) {
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
        throw new Error(`Expected a publication date in YYYY-MM-DD format: ${date}`);
    }
    return date;
}

async function readPhoto(photo) {
    const file = assetPath(photo?.file, /\.(avif|gif|jpe?g|png|svg|webp)$/i);
    if (typeof photo.alt !== "string" || !photo.alt.trim()) {
        throw new Error(`Photo requires alt text: ${photo.file}`);
    }
    if (!(await stat(file.disk)).isFile()) throw new Error(`Not a photo file: ${photo.file}`);
    return { label: file.filename, src: file.url, alt: photo.alt.trim() };
}

export async function buildDesktop(changes = new Map()) {
    const load = path => changes.get("content/" + path) ?? readFile(resolve(contentDir, path), "utf8");
    const catalog = JSON.parse(await load("desktop.json"));
    if (!Array.isArray(catalog?.posts) || !Array.isArray(catalog?.photos)) {
        throw new Error("The catalog requires posts and photos arrays.");
    }

    const [gear, notes, posts, photos] = await Promise.all([
        readDocument(catalog.gear, load),
        Promise.all((catalog.notes ?? []).map(path => readNote(path, load, changes.has("content/" + path)))),
        Promise.all(catalog.posts.map(async post => ({
            ...await readDocument(post?.file, load),
            date: publicationDate(post?.date),
        }))),
        Promise.all(catalog.photos.map(readPhoto)),
    ]);
    const keys = new Set(["blog", "books", "bike", "bikes", "routes", "experience", "projects", "home", "notes", "photos", "index", "desktop", "terminal", "help", "theme", "clear", "exit"]);
    for (const item of [gear, ...notes, ...posts, ...photos]) {
        const slug = item.label.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        item.key = slug || encodeURIComponent(item.label);
        if (keys.has(item.key)) throw new Error(`Duplicate or reserved page key: ${item.key}`);
        keys.add(item.key);
    }
    posts.sort((a, b) => b.date.localeCompare(a.date) || a.label.localeCompare(b.label, "en"));

    gear.items = JSON.parse(await load("gear.json"));
    validateGear(gear.items);
    if (gear.items.length !== (gear.markdown.match(/^### /gm) ?? []).length) throw Error("Gear notes and models must match");

    const books = validateBooks(JSON.parse(await load("books.json")));
    const bikeParts = JSON.parse(await load("bike-parts.json"));
    const parts = new Set();
    for (const { key, name, title, copy } of bikeParts) {
        if (!Object.hasOwn(bikeMounts, key)) throw Error("Use $render-bike-part for " + key);
        if (parts.has(key) || ![name, title, copy].every(value => typeof value === "string" && value.trim())) {
            throw Error("Invalid or duplicate bike part: " + key);
        }
        parts.add(key);
    }
    const commands = JSON.parse(await load("commands.json"));
    const builtins = new Set(["help", "blog", "notes", "experience", "projects", "books", "bike", "routes", "gear", "theme", "clear", "exit", "rm -rf ."]);
    for (const { name, body, builtin } of commands) {
        if (typeof body !== "string" || !body.trim()) throw Error("Missing command text for " + name);
        if (builtin === true && builtins.delete(name)) continue;
        if (builtin || !/^[a-z][a-z0-9-]*$/.test(name) || keys.has(name)) throw Error("Invalid or reserved command: " + name);
        keys.add(name);
    }
    if (builtins.size) throw Error("Missing built-in commands: " + [...builtins].join(", "));
    const data = JSON.stringify({ gear, notes, posts, photos, books, bikeParts, commands }, null, 4);
    return `const desktopData = ${data};\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    try {
        await writeFile(resolve(contentDir, "desktop-data.js"), await buildDesktop());
    } catch (error) {
        console.error(`Could not sync desktop content. ${error.message}`);
        process.exitCode = 1;
    }
}
