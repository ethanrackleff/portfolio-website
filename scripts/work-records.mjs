const sectionPattern = /^    (experience|projects): \[\r?\n[\s\S]*?^    \],?$/gm;
const itemPattern = /^        \{\n[\s\S]*?^        \},?$/gm;
const fieldPattern = /^            (name|url|role|date|icon|art|story|notes): (\[\n[\s\S]*?^            \]|[^\n]+),\n/gm;

function parseString(value) {
    if (value.startsWith("'") && value.endsWith("'")) {
        value = '"' + value.slice(1, -1).replace(/\\'|"/g, c => c === '"' ? '\\"' : "'") + '"';
    }
    const result = JSON.parse(value);
    if (typeof result !== "string") throw new Error("Expected a quoted work field in script.js");
    return result;
}

function decode(value) {
    return value.replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
}

function markdown(value) {
    return decode(value.replace(/<a href="([^"]+)">([^<]+)<\/a>/g, "[$2]($1)").replace(/<i>([^<]+)<\/i>/g, "*$1*"));
}

function readItem(block, section) {
    const item = {};
    for (const [, field, value] of block.matchAll(fieldPattern)) {
        if (Object.hasOwn(item, field)) throw new Error("Duplicate work field " + field);
        item[field] = field === "notes"
            ? value.split("\n").slice(1, -1).map(line => parseString(line.trim().replace(/,$/, "")))
            : parseString(value);
    }
    const id = section === "Projects" ? item.art : item.icon;
    if (!id || !item.name || !item.story || !item.notes) {
        throw new Error("Expected artwork, name, story and notes in each script.js work item");
    }
    return {
        section,
        key: (section === "Projects" ? "project-" : "role-") + id,
        title: decode(item.name),
        label: decode(item.role ?? ""),
        link: decode(item.url ?? ""),
        body: [
            item.date && "**Date** " + decode(item.date),
            markdown(item.story),
            item.notes.map(note => "- " + markdown(note)).join("\n"),
        ].filter(Boolean).join("\n\n"),
    };
}

function visit(source, transform) {
    const keys = new Set();
    const sections = new Set();
    const result = source.replace(sectionPattern, (group, kind) => {
        const section = kind === "projects" ? "Projects" : "Experience";
        sections.add(section);
        const normalized = group.replaceAll("\r\n", "\n");
        const updated = normalized.replace(itemPattern, block => {
            const record = readItem(block, section);
            if (keys.has(record.key)) throw new Error("Duplicate work key " + record.key);
            keys.add(record.key);
            return transform(block, record);
        });
        if (updated === normalized) return group;
        return group.includes("\r\n") ? updated.replaceAll("\n", "\r\n") : updated;
    });
    if (sections.size !== 2 || !keys.size) throw new Error("Cannot read work entries from script.js");
    return result;
}

export function readWork(source) {
    const records = [];
    visit(source, (block, record) => {
        records.push(record);
        return block;
    });
    return records;
}

function escape(value) {
    if (/[\r\n\0]|<\/?[a-z!][^>]*>/i.test(value)) throw new Error("Use plain text or Markdown, without HTML");
    return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function link(value) {
    if (!/^https?:\/\/[^\s"<>\\]+$/i.test(value)) throw new Error("Expected a public HTTP(S) link");
    const url = new URL(value);
    if (url.username || url.password) throw new Error("Work links must not contain credentials");
    return escape(value);
}

function inline(value) {
    const token = /\[([^\]]+)\]\(((?:[^()]|\([^()]*\))+)\)|\*([^*]+)\*/g;
    let result = "", start = 0;
    for (const match of value.matchAll(token)) {
        const [, text, url, italic] = match;
        result += escape(value.slice(start, match.index));
        result += italic ? '<i>' + escape(italic) + '</i>' : '<a href="' + link(url) + '">' + escape(text) + '</a>';
        start = match.index + match[0].length;
    }
    return result + escape(value.slice(start));
}

function bodyFields(body) {
    const lines = body.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const date = lines[0]?.match(/^\*\*Date\*\*\s+(.+)$/);
    if (date) lines.shift();
    if (!lines.length || /^[-*] /.test(lines[0]) || lines.slice(1).some(line => !/^[-*] .+/.test(line))) {
        throw new Error("Work pages require a story paragraph followed by a bullet list of notes");
    }
    const story = inline(lines.shift());
    const notes = lines.map(line => inline(line.slice(2)));
    if (!notes.length) throw new Error("Expected at least one work note");
    return { date: date ? escape(date[1]) : "", story, notes };
}

function patch(block, before, after) {
    for (const name of ["title", "label", "link", "body"]) {
        if (typeof after[name] !== "string") throw new Error("Missing work field " + name);
    }
    if (after.section !== before.section || !after.title.trim()) throw new Error("Invalid work section or title");
    if (after.section === "Projects" && after.label) throw new Error("The role field is for Experience only");
    const changes = new Map();
    if (before.title !== after.title) changes.set("name", escape(after.title));
    if (before.label !== after.label) changes.set("role", escape(after.label));
    if (before.link !== after.link) changes.set("url", after.link && link(after.link));
    if (before.body !== after.body) {
        const previous = bodyFields(before.body);
        for (const [field, value] of Object.entries(bodyFields(after.body))) {
            if (JSON.stringify(previous[field]) !== JSON.stringify(value)) changes.set(field, value);
        }
    }
    const line = (name, value) => {
        if (!value) return "";
        const literal = Array.isArray(value)
            ? "[\n" + value.map(note => "                " + JSON.stringify(note) + ",\n").join("") + "            ]"
            : JSON.stringify(value);
        return "            " + name + ": " + literal + ",\n";
    };
    const changed = block.replace(fieldPattern, (current, name) => {
        if (!changes.has(name)) return current;
        const value = changes.get(name);
        changes.delete(name);
        return line(name, value);
    });
    const added = [...changes].map(([key, value]) => line(key, value)).join("");
    return added ? changed.replace(/^            story: /m, () => added + "            story: ") : changed;
}

export function updateWork(source, records) {
    const pending = new Map(records.map(record => [record.key, record]));
    if (pending.size !== records.length) throw new Error("Duplicate work update");
    const result = visit(source, (block, before) => {
        if (!pending.has(before.key)) return block;
        const after = pending.get(before.key);
        pending.delete(before.key);
        return patch(block, before, after);
    });
    if (pending.size) throw new Error("Add artwork and a script.js entry first for " + [...pending.keys()].join(", "));
    return result;
}
