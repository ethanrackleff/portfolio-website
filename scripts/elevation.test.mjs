import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const read = file => readFileSync(new URL("../content/"+file, import.meta.url), "utf8");
const map = runInNewContext(read("austin-map.js") + "\naustinMap");
const elevations = runInNewContext(read("elevation.js") + "\nrouteElevations");

test("every ride has a continuous profile sampled over its full map path", () => {
    const routes = Object.keys(map).filter(key => Array.isArray(map[key].line));
    assert.deepEqual(Object.keys(elevations).sort(), routes.sort());
    for (const key of routes) {
        const {line} = map[key];
        const samples = elevations[key];
        let length = 0;
        for (let i=1; i<line.length; i++) {
            length += Math.hypot(line[i][0]-line[i-1][0], line[i][1]-line[i-1][1]);
        }
        assert.equal(samples.length, Math.ceil(length/5)+1, key);
        assert(samples.every(h=>Number.isInteger(h) && h>300 && h<1200), key);
        assert(Math.max(...samples)>Math.min(...samples), key);
        for (let i=1; i<samples.length; i++) assert(Math.abs(samples[i]-samples[i-1])<60, key);
    }
});

test("rides sharing the same start or finish have matching elevations there", () => {
    const endpoints = new Map();
    for (const [key,samples] of Object.entries(elevations)) {
        for (const index of [0,-1]) {
            const point = map[key].line.at(index).join(",");
            if (endpoints.has(point)) assert.equal(samples.at(index), endpoints.get(point), key);
            endpoints.set(point,samples.at(index));
        }
    }
});
