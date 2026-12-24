import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readWork, updateWork } from "./work-records.mjs";

const source = readFileSync(new URL("../script.js", import.meta.url), "utf8");
const records = readWork(source);

test("script.js round-trips without formatting changes or HTML in Notion", () => {
    assert(records.some(row => row.section === "Experience"));
    assert(records.some(row => row.section === "Projects"));
    assert.equal(new Set(records.map(row => row.key)).size, records.length);
    for (const row of records) assert.doesNotMatch(row.body, /<\/?\w+[^>]*>/);
    assert.equal(updateWork(source, records), source);
    const windows = source.replace(/\r?\n/g, "\r\n");
    assert.deepEqual(readWork(windows), records);
    assert.equal(updateWork(windows, records), windows);
});

test("changing a title leaves all other fields, including build images, untouched", () => {
    const original = records.find(row => row.section === "Projects");
    const updated = { ...original, title: 'New "title" & subtitle' };
    const result = updateWork(source, [updated]);
    const withoutNames = s => s.replace(/^            name: .+$/gm, "");
    assert.equal(withoutNames(result), withoutNames(source));
    assert.deepEqual(readWork(result), records.map(row => row === original ? updated : row));
    assert.equal(updateWork(result, [updated]), result);
});

test("multiple updates support date and link changes, Markdown links, and bullet notes", () => {
    const examples = records.filter(row => row.section === "Experience").slice(0, 2).map((row, i) => ({
        ...row, title: "Example", label: "Lead",
        link: i ? "" : "https://example.org/a?b=1&c=2",
        body: (i ? "" : "**Date** January 2026–Present\n\n") +
            'I built *this* and [that](https://example.org/) for "A & B".\n\n- One\n- Two',
    }));
    const result = updateWork(source, examples);
    assert.deepEqual(readWork(result), records.map(row => examples.find(e => e.key === row.key) ?? row));
    assert.match(result, /<i>this<\/i>/);
    const story = JSON.parse(result.match(/^            story: ("I built <i>this<\/i>.*),$/m)[1]);
    assert(story.includes('<a href="https://example.org/">that</a>'));
    assert.equal(updateWork(result, examples), result);
});

test("unknown keys, conflicting updates, HTML, unsafe links and malformed notes fail closed", () => {
    const original = records[0];
    assert.throws(() => updateWork(source, [original, original]), /Duplicate/);
    for (const edit of [
        {key: "new-unknown"}, {title: '<img src="x">'}, {link: "javascript:foo()"},
        {link: 'https://example.org/" onclick="foo()'}, {link: "https://name:pass@example.org"},
        {body: "<svg onload=alert(1)>\n\n- One"}, {body: "No notes"},
        {body: "A [bad link](javascript:alert(1))\n\n- One"},
    ]) assert.throws(() => updateWork(source, [{...original, ...edit}]));
});
