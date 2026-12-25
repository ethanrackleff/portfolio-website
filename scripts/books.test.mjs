import test from "node:test";
import assert from "node:assert/strict";
import { booksFromRows, validateBooks } from "./books.mjs";

const query = (...results) => ({ results, has_more:false });
const id = "a".repeat(32);
const url = "https://app.notion.com/p/" + id;
const row = (fields = {}, text = "<blank-page>No blocks</blank-page>") => ({
    Book:"A Book", Author:"A. Writer", "Topic / Category":null, url, page:{id, text}, ...fields,
});

test("blank books contain only normalized titles and authors, sorted independently of Notion row order", () => {
    const data = query(
        row({ Book:"<b>Signal &amp; Noise</b>", Author:"Casey Green", "date:Started:start":"2026-12-24", body:"private" }),
        row({ Book:"[Tools  &amp;\n Objects](https://example.org)", Author:"<i>Sam &#x26; Lee</i>", Stage:"Ready" }),
        row({ Book:"<span color=\"red\">A Book</span>", Author:"Zo&#235;", "Topic / Category":'["private"]' }),
        row({ Book:"A Book", Author:null }),
        { Book:"Private draft", Stage:"Draft" }
    );
    const expected = [
        { title:"A Book", author:"" },
        { title:"A Book", author:"Zoë" },
        { title:"Signal & Noise", author:"Casey Green" },
        { title:"Tools & Objects", author:"Sam & Lee" },
    ];
    assert.deepEqual(booksFromRows(data), expected);
    assert.deepEqual(booksFromRows(query(...data.results.reverse())), expected);
    assert.deepEqual(booksFromRows(query()), []);
});

test("drafts and Interview Prep books are filtered before requiring a page fetch", () => {
    const excluded = ["Interview Prep", {name:"  interview   PREP "}];
    assert.deepEqual(booksFromRows(query(
        {Stage:"Draft"},
        {"Topic / Category":'["Fiction","Interview Prep"]'},
        {"Topic / Category":["Fiction", ...excluded]},
        {"Topic / Category":[excluded[1]]},
        row({"Topic / Category":[{name:"Fiction"}, "Interview Prep History"]})
    )), [{title:"A Book",author:"A. Writer"}]);
});

test("a stale query cannot publish a newly excluded book", () => {
    for (const fields of [{Stage:"Draft"}, {"Topic / Category":["Other","Interview Prep"]}]) {
        const text = `<properties>${JSON.stringify(fields)}</properties><content>private</content>`;
        assert.throws(() => booksFromRows(query(row({}, text))), /eligibility changed/);
    }
});

test("quotes, source ranges and notes remain in reading order without page metadata or empty blocks", () => {
    const text = [
        "<properties><content>private</content></properties>", "<content>", ">", "", "<p />",
        "> “A <b>small</b> signal.”", "", "— p. 12", "> \"Another one.\"", "— pp. 14 - 16",
        "## Notes", "Look <i>again</i>.", "", "[Another thought](https://private.example)",
        "</content>", "<parent-data-source-schema>private</parent-data-source-schema>",
    ].join("\n");
    const [book] = booksFromRows(query(row({page:{id:url, url:url+"?pvs=123", text}})));
    assert.deepEqual(book, {title:"A Book", author:"A. Writer", pages:[
        {kind:"quote", text:"A small signal.", source:"12"},
        {kind:"quote", text:"Another one.", source:"14–16"},
        {kind:"note", text:"Look again."},
        {kind:"note", text:"Another thought"},
    ]});
    assert.deepEqual(booksFromRows(query(row({}, "<content>\n>\n<p />\n</content>"))),
        [{title:"A Book",author:"A. Writer"}]);
});

test("partial queries, missing titles and non-text attributes fail before replacing the shelf", () => {
    for (const input of [null, [], {}, {results:[]}, {...query(),has_more:true}, {...query(),truncated:true},
        {...query(),next_cursor:"more"}, query({}), query(row({Book:" <b></b> "})), query(row({Author:[{}]}))]) {
        assert.throws(() => booksFromRows(input));
    }
});

test("missing categories, mismatched identities and incomplete or unsupported book pages fail closed", () => {
    for (const category of [undefined, "broken JSON", {}, [{}]]) {
        assert.throws(() => booksFromRows(query(row({"Topic / Category":category}))));
    }
    const page = row().page;
    for (const invalid of [null, {}, {...page,id:"b".repeat(32)}, {...page,url:"b".repeat(32)},
        {...page,truncated:true}, {...page,unknown_block_count:1}, {...page,has_more:true},
        {id,text:"<content>partial"}, {id,text:"<content><embed src='private'/></content>"},
        {id,text:"<content>![private](https://private.example)</content>"},
        {id,text:"<content></content><content>duplicate</content>"},
        {id,text:"<content>— p. 13</content>"}]) {
        assert.throws(() => booksFromRows(query(row({page:invalid}))));
    }
});

test("the build rejects private metadata and unsupported or encoded markup", () => {
    const book = { title:"A Book", author:"A. Reader" };
    assert.throws(() => validateBooks([{...book, Started:"2026-12-24"}]));
    const quote = {kind:"quote",text:"A signal."};
    for (const invalid of [[], [{...quote,url}], [{...quote,source:"p. 12"}], [{...quote,kind:"image"}]]) {
        assert.throws(() => validateBooks([{...book,pages:invalid}]));
    }
    for (const value of ["<mention url='private'/>", "https://private", "app.notion.com/p/a",
        "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", "&lt;script&gt;", "a\0b"]) {
        assert.throws(() => booksFromRows(query(row({Author:value}))));
        assert.throws(() => validateBooks([{...book,title:value}]));
        assert.throws(() => validateBooks([{...book,pages:[{...quote,text:value}]}]));
    }
});
