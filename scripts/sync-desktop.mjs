import { execFileSync } from "node:child_process";
import { readFile, stat, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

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

async function readDocument(path) {
    const source = assetPath(path, /\.md$/i);
    return {
        label: source.filename,
        source: source.url,
        markdown: await readFile(source.disk, "utf8"),
    };
}

async function readNote(path) {
    const note = await readDocument(path);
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

try {
    const catalog = JSON.parse(await readFile(resolve(contentDir, "desktop.json"), "utf8"));
    if (!Array.isArray(catalog?.posts) || !Array.isArray(catalog?.photos)) {
        throw new Error("The catalog requires posts and photos arrays.");
    }

    const [gear, notes, posts, photos] = await Promise.all([
        readDocument(catalog.gear),
        Promise.all((catalog.notes ?? []).map(readNote)),
        Promise.all(catalog.posts.map(async post => ({
            ...await readDocument(post?.file),
            date: publicationDate(post?.date),
        }))),
        Promise.all(catalog.photos.map(readPhoto)),
    ]);
    const keys = new Set(["blog", "bikes", "routes", "experience", "projects", "home", "notes", "photos", "index", "desktop", "terminal", "help", "theme", "clear", "exit"]);
    for (const item of [gear, ...notes, ...posts, ...photos]) {
        const slug = item.label.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        item.key = slug || encodeURIComponent(item.label);
        if (keys.has(item.key)) throw new Error(`Duplicate or reserved page key: ${item.key}`);
        keys.add(item.key);
    }
    posts.sort((a, b) => b.date.localeCompare(a.date) || a.label.localeCompare(b.label, "en"));

    const data = JSON.stringify({ gear, notes, posts, photos }, null, 4);
    await writeFile(resolve(contentDir, "desktop-data.js"), `const desktopData = ${data};\n`);
} catch (error) {
    console.error(`Could not sync desktop content. ${error.message}`);
    process.exitCode = 1;
}
