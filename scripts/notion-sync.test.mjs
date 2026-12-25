import test from "node:test";
import assert from "node:assert/strict";
import { plan } from "./notion-sync.mjs";
import { readSite, read } from "./site-records.mjs";
import { fromPage, pending, recordKey, fingerprint } from "./notion-pages.mjs";

const rows = readSite();
const ledger = ".agents/skills/portfolio-sync/state.json";
const example = (section, key) => rows.find(r => r.section === section && r.key === key);
function page(row, i, overrides = {}) {
    const id = i.toString(16).padStart(32, "0");
    const properties = {
        Name:row.title, Section:row.section, Key:row.key, Label:row.label, Link:row.link,
        "date:Published:start":row.date, Edited:"2026-12-24T11:00:00Z", url:"https://app.notion.com/p/" + id,
        ...overrides,
    };
    return { id, text:"<properties>\n" + JSON.stringify(properties) + "\n</properties>\n<content>\n" + row.body + "\n</content>" };
}

const pages = rows.map((row, i) => page(row, i));
const initial = await plan(pages, {});
const baseline = JSON.parse(initial.files.get(ledger));

test("the whole catalog round-trips, including rendered work links and built-ins", async () => {
    assert.deepEqual(initial.changed, []);
    assert.equal(Object.keys(baseline).length, rows.length);
    assert.equal((await plan(pages, baseline)).files.size, 0);
    assert.deepEqual(pending(pages.map(p => JSON.parse(p.text.split("\n")[1])), baseline), []);
    assert.throws(() => pending({has_more:true}, baseline), /all result pages/);
});

test("blank stage is included, drafts, including existing posts, are skipped", async () => {
    const draft = page({section:"Blog", title:"Private", body:"private copy"}, 800, {Stage:"Draft"});
    const entry = page({section:"Blog", title:"Rain in Kyoto 801", body:"Two <i>quiet</i> streets.", date:"2026-12-24"}, 801);
    const old = page({...rows[0], body:"draft change"}, 0, {Stage:"Draft"});
    const result = await plan([draft, entry, old], baseline);
    assert.deepEqual(result.changed, ["Blog/rain-in-kyoto-801"]);
    assert.equal(result.files.get("content/posts/rain-in-kyoto-801.md"), "# Rain in Kyoto 801\n\nTwo *quiet* streets.\n");
    assert.doesNotMatch(result.files.get("content/desktop-data.js"), /private copy|draft change/);
    const next = JSON.parse(result.files.get(ledger));
    assert.equal(fromPage(page({section:"Blog",title:"Renamed",body:"hello"},801),next).item.key, "rain-in-kyoto-801");
});

test("copy changes preserve identity, separate modeling notes and include new terminal output", async () => {
    const mac = example("Gear","macbook-pro"), bike = example("Bikes","edge");
    const edits = [page({...mac,body:"New laptop copy."},rows.indexOf(mac)),
        page({...bike,body:"Mounted on my bars."},rows.indexOf(bike)),
        page({section:"Terminal",title:"test-sync-cmd-880",body:"My current book."},880)];
    const {files} = await plan(edits,baseline);
    assert(!files.has("content/gear.json"));
    const after = readSite(path => files.get(path) ?? read(path));
    assert.equal(after.find(r=>r.key === mac.key).body, "New laptop copy.");
    assert.equal(after.find(r=>r.key === bike.key).body, "Mounted on my bars.");
    for(const row of rows.filter(r=>r!==mac&&r!==bike)) {
        assert.equal(fingerprint(after.find(r=>recordKey(r)===recordKey(row))),fingerprint(row));
    }
    assert.match(files.get("content/desktop-data.js"),/My current book/);
});

test("new models require the corresponding renderer and private notes stay out of the site", async () => {
    const device = page({section:"Gear",title:"Sample fixture 900",label:"Desk",body:"Extra display."}, 900, {"Render notes":"Private stand reference"});
    const part = page({section:"Bikes", title:"Sample fixture 901", label:"Bag", body:"Carries a tube."},901);
    await assert.rejects(plan([device],baseline),/Review/);
    await assert.rejects(plan([device],baseline,{"Gear/sample-fixture-900":{reviewed:true}}),/render-gear/);
    await assert.rejects(plan([part],baseline),/render-bike-part/);
    const {files} = await plan([device],baseline,{"Gear/sample-fixture-900":{model:"paper",reviewed:true}});
    assert.doesNotMatch([...files.values()].join(""),/Private stand reference/);
    assert.match(files.get("content/desktop-data.js"),/Sample fixture 900/);
});

test("conflicting changes, duplicate keys, missing source blocks and unsafe paths are blocked", async () => {
    const current=rows[0], key=recordKey(current);
    const changed = page({...current,body:"Revised."},0);
    await assert.rejects(plan([changed],{...baseline,[key]:{...baseline[key],content:"drift"}}),/Local edits/);
    await assert.rejects(plan([changed,changed],baseline),/Duplicate/);
    await assert.rejects(plan([{...changed,truncated:true}],baseline),/Incomplete/);
    await assert.rejects(plan([page({...current,key:"../escape"},920)],baseline),/Invalid/);
    await assert.rejects(plan([page({title:"clear",section:"Terminal",body:"clash"},930)],baseline),/Duplicate/);
    await assert.rejects(plan([page({title:"Bad date",section:"Blog",date:"2026-02-30",body:"Test"},940)],baseline),/publication date/);
});

test("an explicit release date persists while Published is blank", async () => {
    const post = { section:"Blog", title:"Release fixture 957", body:"A short post." };
    const key = "Blog/release-fixture-957";
    const batch = [page(post, 957)];
    await assert.rejects(plan(batch, baseline), /Published date/);
    const first = await plan(batch, baseline, { [key]:{ published:"2026-12-24" } });
    const decision = JSON.parse(first.files.get(ledger))[key];
    assert.equal(decision.published, "2026-12-24");
    assert.equal(JSON.parse(first.files.get("content/desktop.json")).posts.at(-1).date, decision.published);
    const existing = rows[0];
    const saved = { ...baseline, [recordKey(existing)]:{ ...baseline[recordKey(existing)], published:existing.date } };
    assert.equal((await plan([page({ ...existing, date:undefined }, 0)], saved)).files.size, 0);
});
