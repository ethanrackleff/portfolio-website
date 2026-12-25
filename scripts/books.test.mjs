import test from "node:test";
import assert from "node:assert/strict";
import { booksFromRows, validateBooks } from "./books.mjs";

const query = (...results) => ({ results, has_more:false });

test("the shelf contains only normalized titles and authors, sorted independently of Notion row order", () => {
    const data = query(
        { Book:"<b>Signal &amp; Noise</b>", Author:"Casey Green",
            url:"https://app.notion.com/p/private", "date:Started:start":"2026-12-24", body:"private" },
        { Book:"[Tools  &amp;\n Objects](https://example.org)", Author:"<i>Sam &#x26; Lee</i>", Stage:"Ready" },
        { Book:"<span color=\"red\">A Book</span>", Author:"Zo&#235;", "Topic / Category":'["private"]' },
        { Book:"A Book", Author:null },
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

test("partial queries, missing titles and non-text attributes fail before replacing the shelf", () => {
    for (const input of [null, [], {}, {results:[]}, {...query(),has_more:true}, {...query(),truncated:true},
        {...query(),next_cursor:"more"}, query({}), query({Book:" <b></b> "}), query({Book:"Book", Author:[{}]})]) {
        assert.throws(() => booksFromRows(input));
    }
});

test("the build rejects private metadata and unsupported or encoded markup", () => {
    const book = { title:"A Book", author:"A. Reader" };
    assert.throws(() => validateBooks([{...book, Started:"2026-12-24"}]));
    for (const value of ["<mention url='private'/>", "https://private", "app.notion.com/p/a",
        "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee", "&lt;script&gt;", "a\0b"]) {
        assert.throws(() => booksFromRows(query({Book:"A Book", Author:value})));
        assert.throws(() => validateBooks([{...book,title:value}]));
    }
});
