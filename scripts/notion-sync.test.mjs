import test from "node:test";
import assert from "node:assert/strict";
import { plan } from "./notion-sync.mjs";
import { readSite, read } from "./site-records.mjs";
import { fromPage, pending, recordKey, fingerprint } from "./notion-pages.mjs";

const rows = readSite().filter(row => row.section !== "Applications");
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
const application = {
    Name:"Books", Section:"Applications", Key:"books", Stage:"Ready", Edited:"2026-12-24T11:00:00Z",
    url:"https://app.notion.com/p/" + "a".repeat(32), Link:"https://www.notion.so/Books-" + "b".repeat(32),
};
const books = JSON.parse(read("content/books.json"));
function bookRow({title,author,pages = []}, i = 0) {
    const id = (i + 1).toString(16).padStart(32, "0");
    const body = pages.map(({kind,text,source}) =>
        (kind === "quote" ? "> " : "") + text + (source ? "\n— p. " + source : "")).join("\n\n");
    return { Book:title, Author:author, "Topic / Category":null, url:"https://app.notion.com/p/" + id,
        page:{id, text:"<content>\n" + body + "\n</content>"} };
}
const bookshelf = { application, has_more:false, results:books.map(bookRow) };
const index = {results:[...pages.map(p => JSON.parse(p.text.split("\n")[1])), application], has_more:false,
    bookshelf:{results:bookshelf.results, has_more:false}};
const initial = await plan({pages,bookshelf}, {});
const baseline = JSON.parse(initial.files.get(ledger));

test("the whole catalog round-trips, including rendered work links and built-ins", async () => {
    assert.deepEqual(initial.changed, []);
    assert.equal(Object.keys(baseline).length, rows.length + 1);
    assert.equal((await plan(pages, baseline)).files.size, 0);
    assert.deepEqual(pending(index, baseline), []);
    assert.deepEqual(pending(pages.map(p => JSON.parse(p.text.split("\n")[1])), baseline), []);
    assert.throws(() => pending({has_more:true}, baseline), /all result pages/);
});

test("the bookshelf detects page edits independently of app timestamps without exporting private metadata", async () => {
    const book = {title:"Small Signals",author:"A. Writer",pages:[{kind:"quote",text:"Look twice.",source:"42"}]};
    const results = [{...bookRow(book),Notes:"private journal"},
        {Book:"Private practice", "Topic / Category":'["Interview Prep"]'},
        {Book:"Unpublished book",Stage:"Draft"}];
    const query = {...index, bookshelf:{results, has_more:false}};
    assert.deepEqual(pending(query, baseline), [{Section:"Applications",Name:"Books",url:application.url}]);
    const {changed,files} = await plan({pages:[],bookshelf:{...bookshelf,results}}, baseline);
    assert.deepEqual(changed, ["Applications/books"]);
    assert.deepEqual(JSON.parse(files.get("content/books.json")), [book]);
    assert.match(files.get("content/desktop-data.js"),/Small Signals/);
    assert.match(files.get("content/desktop-data.js"),/Look twice/);
    assert.doesNotMatch([...files.values()].join(""),/private journal|Unpublished book|Private practice|bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb/);
    const next = JSON.parse(files.get(ledger));
    results[0].Notes = "Another private note";
    assert.deepEqual(pending(query, next), []);
    results[0].page.text = "<content>Changed my mind.</content>";
    assert.deepEqual(pending(query, next), [{Section:"Applications",Name:"Books",url:application.url}]);
    delete results[0].page;
    assert.throws(() => pending(query, next), /page/i);
    await assert.rejects(plan({pages:[],bookshelf:{...bookshelf,results}}, next), /page/i);
});

test("the mirror blocks partial results, source changes, identity collisions and local drift", async () => {
    const batch = (overrides = {}) => ({pages:[],bookshelf:{...bookshelf, results:[bookRow({title:"New title"})], ...overrides}});
    assert.throws(() => pending({...index,bookshelf:{...index.bookshelf,has_more:true}}, baseline), /all Books/);
    assert.throws(() => pending({...index,results:[]}, baseline), /one Books application/);
    await assert.rejects(plan(batch({has_more:true}),baseline), /all Books/);
    await assert.rejects(plan(batch({application:{...application,Link:application.url}}),baseline), /database changed/);
    await assert.rejects(plan(batch({application:{...application,url:"c".repeat(32)}}),baseline), /Duplicate/);
    await assert.rejects(plan(batch(),{...baseline,"Applications/books":{...baseline["Applications/books"],content:"drift"}}),/Local edits/);
    await assert.rejects(plan([page({section:"Applications",key:"books",title:"Books",body:"private"},1010)],baseline),/complete bookshelf/);
    const draft = {...application,Stage:"Draft"};
    assert.deepEqual(pending({...index,results:[draft]},baseline), []);
    assert.equal((await plan(batch({application:draft}),baseline)).files.size, 0);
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
    const mac = example("Gear","macbook-pro"), bike = example("Bike","edge");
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
    const part = page({section:"Bike", title:"Sample fixture 901", label:"Bag", body:"Carries a tube."},901);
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
