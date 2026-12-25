import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readWork } from "./work-records.mjs";
import { validateBooks } from "./books.mjs";

export const root = fileURLToPath(new URL("../", import.meta.url));
export const slug = s => s.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const read = path => readFileSync(resolve(root, path), "utf8");
export const json = path => JSON.parse(read(path));

export function bookRecord(books) {
    return { section:"Applications", key:"books", title:"Books", body:JSON.stringify(validateBooks(books)) };
}

export function readSite(load = read) {
    const content = name => load("content/" + name);
    const catalog = JSON.parse(content("desktop.json"));
    const result = [];
    for (const { file, date } of [...catalog.posts, ...catalog.notes.map(file => ({ file }))]) {
        const [heading, ...body] = content(file).trim().split("\n");
        if (!heading.startsWith("# ")) throw Error("Expected a title in " + file);
        result.push({ section: date ? "Blog" : "Notes", key: slug(file.split("/").pop().slice(0, -3)),
            title: heading.slice(2), date, body: body.join("\n").trim() });
    }
    result.push(bookRecord(JSON.parse(content("books.json"))));
    const devices = JSON.parse(content("gear.json"));
    const entries = content(catalog.gear).split(/^### /m).slice(1);
    if (devices.length !== entries.length) throw Error("Gear notes and models must match");
    devices.forEach(({key, title}, i) => {
        const [label, ...lines] = entries[i].trim().split("\n");
        result.push({ section: "Gear", key, title, label, body: lines.join("\n").trim() });
    });
    for (const {key, title, name, copy} of JSON.parse(content("bike-parts.json"))) {
        result.push({ section: "Bike", key, title, label: name, body: copy });
    }
    for (const {name, body} of JSON.parse(content("commands.json"))) {
        result.push({ section: "Terminal", key: slug(name), title: name, body });
    }
    result.push(...readWork(load("script.js")));
    const map = load("content/austin-map.js");
    const routes = load("routes.js");
    for (const [, key,title,returning] of routes.matchAll(/\{ key: "(\w+)", name: "([^"]+)", outAndBack: (true|false) \}/g)) {
        const data = map.split("    " + key + ": ")[1].split("\n")[0].replace(/,$/, "");
        const {miles, stops} = JSON.parse(data);
        result.push({ section:"Favorite Routes", key, title, label: returning === "true" ? "Out and back" : "Loop",
            link: routes.match(/const profile = "([^"]+)"/)[1], body: miles + " mi\n\n" + stops.map(([stop]) => "- " + stop).join("\n") });
    }
    const weather = load("weather.js");
    for (const [, id, title] of load("settings.js").matchAll(/(\w+): \{ name: "([^"]+)", aliases:/g)) {
        const [station,,,zone] = JSON.parse(weather.split("        " + id + ": ")[1].split("\n")[0].replace(/,$/, ""));
        result.push({ section:"Places", key: slug(id), title, label: station, body: "Local time in `" + zone + "`." });
    }
    return result;
}
