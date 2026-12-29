/*
 * The school's rooms: finishes (paint, tiles, wood, cloth, metal) and the light of ceiling lamps and windows.
 * Both are worked out inside the materials' shader. The light is counted once per floor on a plan of 0.25 m cells
 * (walls stop it) and read from one texture, so it costs no lamps, shadows or extra passes while walking.
 * Compare with ?off=textures (none of it) and ?off=roomlight (finishes only).
 */
(function () {
'use strict';

const CELL = 0.25, PAD = 4;                 // metres; empty cells round every plan
let plans = [], COLS = 0, ROWS = 0, data = null, light = null;
const day = { value: new THREE.Color(1, 1, 1) }, on = { value: 1 }, map = { value: null };

// list = [{k, f, x0, z0, width, depth, base, lid, next}] in world metres; every floor gets its own place in the texture
function setup(list) {
    plans = list.map(p => ({ ...p, nx: Math.ceil(p.width / CELL) + PAD * 2, nz: Math.ceil(p.depth / CELL) + PAD * 2 }));
    COLS = Math.max(...plans.map(p => p.nx));
    ROWS = 0;
    plans.forEach(p => { p.row = ROWS; ROWS += p.nz; });
    data = new Uint8Array(COLS * ROWS * 4);
    for (let i = 0; i < data.length; i += 4) data.set([110, 60, 40, 0], i);
    light = map.value = new THREE.DataTexture(data, COLS, ROWS, THREE.RGBAFormat);
    light.magFilter = light.minFilter = THREE.LinearFilter;
    light.needsUpdate = true;
}

// R lamps, G daylight, B walls near by, A furniture on the floor. All boxes are [x, z, width, depth] from the plan's corner.
function count({ nx, nz }, { walls, windows, lamps, things }) {
    const N = nx * nz, wall = new Uint8Array(N), lamp = new Float32Array(N), sky = new Float32Array(N), near = new Float32Array(N), under = new Float32Array(N);
    const cells = ([x, z, w, d], fn) => {
        const a = x / CELL + PAD, b = z / CELL + PAD, a1 = a + w / CELL, b1 = b + d / CELL;
        for (let j = Math.max(0, Math.floor(b)); j < Math.min(nz, b1); j++) for (let i = Math.max(0, Math.floor(a)); i < Math.min(nx, a1); i++)
            fn(j * nx + i, Math.max(0, Math.min(i + 1, a1) - Math.max(i, a)) * Math.max(0, Math.min(j + 1, b1) - Math.max(j, b)));
    };
    walls.forEach(r => cells(r, (n, part) => { if (part > 0.08) wall[n] = 1; }));
    things.forEach(r => cells(r, (n, part) => { under[n] = Math.min(1, under[n] + part); }));
    // from a point at cell a, b to every cell within R: nothing behind a wall gets light
    const spread = (a, b, R, out, fn) => {
        for (let j = Math.max(0, Math.floor(b - R)); j <= Math.min(nz - 1, b + R); j++) for (let i = Math.max(0, Math.floor(a - R)); i <= Math.min(nx - 1, a + R); i++) {
            const dx = i + 0.5 - a, dz = j + 0.5 - b, r = Math.hypot(dx, dz), n = j * nx + i;
            if (r > R || wall[n]) continue;
            const v = fn(dx * CELL, dz * CELL, r * CELL) * (1 - (r / R) ** 2);
            if (v < 0.003) continue;
            let free = true;
            for (let s = 1; s < r && free; s++) free = !wall[Math.floor(b + dz * s / r) * nx + Math.floor(a + dx * s / r)];
            if (free) out[n] += v;
        }
    };
    lamps.forEach(([x, z]) => spread(x / CELL + PAD, z / CELL + PAD, 4.5 / CELL, lamp, (dx, dz, r) => (1 + r * r / 1.7) ** -1.6 * 1.25));
    windows.forEach(([x, z, w, d, h, nxOut, nzOut]) => {                    // h = height of the glass, last two = the way out
        const len = Math.max(w, d), n = Math.max(1, Math.round(len / 1.2)), step = len / n;
        for (let i = 0; i < n; i++) {
            const s = (i + 0.5) * step, px = (w > d ? x + s : x + w / 2) - nxOut * (w / 2 + 0.3) , pz = (w > d ? z + d / 2 : z + s) - nzOut * (d / 2 + 0.3);
            spread(px / CELL + PAD, pz / CELL + PAD, 8 / CELL, sky, (dx, dz, r) => step * h * 0.62 * Math.max(0.12, -(dx * nxOut + dz * nzOut) / (r + 0.3)) / (1 + r * r * 0.7));
        }
    });
    // the light of a wall's own cells is that of the cells beside it, so nothing dark leaks out at its foot
    const seen = Uint8Array.from(wall, v => 1 - v), side = [-1, 1, -nx, nx];
    for (let pass = 0; pass < 3; pass++) {
        const was = seen.slice();
        for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) {
            const n = j * nx + i;
            if (was[n]) continue;
            const from = side.map(s => n + s).filter(m => was[m]);
            if (!from.length) continue;
            [lamp, sky].forEach(a => { a[n] = from.reduce((t, m) => t + a[m], 0) / from.length; });
            seen[n] = 1;
        }
    }
    const blur = (a, r) => [1, nx].forEach(s => {
        const b = a.slice();
        for (let n = r * s; n < N - r * s; n++) { let t = 0; for (let o = -r; o <= r; o++) t += b[n + o * s]; a[n] = t / (2 * r + 1); }
    });
    near.set(wall); blur(near, 1); blur(near, 1);
    blur(under, 1); blur(lamp, 1); blur(sky, 1);
    return { lamp, sky, near, under };
}

function bake(k, f, parts) {
    const p = plans.find(q => q.k === k && q.f === f);
    if (!p) return;
    const got = count(p, parts), byte = v => Math.max(0, Math.min(255, Math.round(v)));
    for (let j = 0; j < p.nz; j++) for (let i = 0; i < p.nx; i++) {
        const n = j * p.nx + i, o = ((p.row + j) * COLS + i) * 4;
        data[o] = byte(got.lamp[n] * 100); data[o + 1] = byte(got.sky[n] * 100); data[o + 2] = byte(got.near[n] * 255); data[o + 3] = byte(got.under[n] * 255);
    }
    light.needsUpdate = true;
}

// Each finish changes rTone (colour), rRough (added roughness) and rTilt (slope of the surface, world axes).
// at = metres along the box's longest side and across it, wall = metres along a wall and up from the floor
const WOOD = `float rA = texture2D(surfTex, vec2(at.x / 3.1, at.y / 0.34) + vRSeed).g - 0.5, rB = texture2D(surfTex, vec2(at.x / 2.2, at.y / 0.16) + vRSeed * 1.7).r - 0.5;
    float rRing = sin((at.y * 46.0 + rA * 13.0 + at.x * 0.7) * 1.6);
    rTone = vec3(1.0) + vec3(0.17, 0.2, 0.23) * (rA * 1.7 + rB * 0.55 + rRing * 0.16 * rNear);
    rRough = 0.25 * rB;`;
const FINISH = {
    // painted plaster with a grey skirting board
    paint: { code: `float rA = texture2D(surfTex, wall / 0.42).r - 0.5, rB = texture2D(surfTex, wall / 7.0).g - 0.5;
        rTone = vec3(1.0 + 0.05 * rA * rNear + 0.07 * rB);
        rTilt = 0.35 * rNear * wallSide * (texture2D(surfTex, (wall + vec2(0.004, 0.0)) / 0.42).r - 0.5 - rA);
        if (abs(vRNormal.y) < 0.5 && up < 0.085) { rTone = vec3(0.60, 0.565, 0.52) * (up > 0.075 ? 1.25 : 1.0); rRough = -0.35; }` },
    // porcelain tiles, 0.6 m, each with its own veins
    tile: { code: `vec2 rCell = floor(vRoom.xz / 0.6), rIn = fract(vRoom.xz / 0.6) * 0.6, rEdge = min(rIn, 0.6 - rIn), rPx = max(fwidth(vRoom.xz), vec2(1e-4));
        float rId = fract(sin(dot(rCell, vec2(12.99, 78.23))) * 43758.5), rV = texture2D(surfTex, (rId > 0.5 ? vRoom.xz : vRoom.zx) / 3.3 + rId * 7.0).g - 0.5, rG = texture2D(surfTex, vRoom.xz / 0.6).r - 0.5;
        float rVein = 1.0 - smoothstep(0.0, 0.035, abs(rV + 0.03));
        rTone = vec3(1.0, 0.99, 0.97) * (0.97 + 0.06 * rId + 0.16 * rV + 0.025 * rG * rNear) - vec3(0.05, 0.06, 0.075) * rVein;
        vec2 rLine = (1.0 - smoothstep(vec2(0.0), rPx + 0.004, rEdge)) * min(vec2(1.0), 0.005 / rPx);
        float rGap = max(rLine.x, rLine.y);
        rTone *= 1.0 - 0.34 * rGap; rRough = 0.5 * rGap + 0.25 * rV;` },
    // mineral fibre plates in a white metal grid
    hung: { code: `vec2 rIn = fract(vRoom.xz / 0.6) * 0.6, rEdge = min(rIn, 0.6 - rIn), rPx = max(fwidth(vRoom.xz), vec2(1e-4));
        float rId = fract(sin(dot(floor(vRoom.xz / 0.6), vec2(12.99, 78.23))) * 43758.5), rE = min(rEdge.x, rEdge.y), rP = max(rPx.x, rPx.y);
        float rPit = smoothstep(0.6, 0.72, texture2D(surfTex, vRoom.xz / 0.7 + rId).r) * rNear;
        float rGrid = 1.0 - smoothstep(0.012, 0.012 + rP, rE), rGroove = (1.0 - smoothstep(0.004, 0.006 + rP, abs(rE - 0.016))) * min(1.0, 0.008 / rP);
        rTone = mix(vec3(0.965 + 0.05 * rId - 0.2 * rPit), vec3(1.04), rGrid) * (1.0 - 0.3 * rGroove);` },
    wood: { bevel: true, code: WOOD },
    // stage and other floors of planks
    planks: { code: `at = vRoom.xz; at.y = mod(vRoom.z, 0.14); float rBoard = floor(vRoom.z / 0.14); at.x += rBoard * 0.73;
        ${WOOD}
        float rEnd = min(mod(at.x, 1.8), 1.8 - mod(at.x, 1.8)), rLong = min(at.y, 0.14 - at.y), rP = max(fwidth(vRoom.z), 1e-4);
        rTone *= (0.93 + 0.14 * fract(sin(rBoard * 12.99 + floor(at.x / 1.8) * 78.2) * 43758.5)) * (1.0 - 0.4 * (1.0 - smoothstep(0.0, rP + 0.003, min(rEnd, rLong))) * min(1.0, 0.004 / rP));` },
    cloth: { bevel: true, code: `vec2 rW = at * 900.0; float rA = texture2D(surfTex, at / 0.31 + vRSeed).r - 0.5;
        float rFine = 1.0 - smoothstep(0.0008, 0.003, max(fwidth(at.x), fwidth(at.y)));
        rTone = vec3(1.0 + 0.16 * rA + 0.16 * rFine * sin(rW.x) * sin(rW.y)); rRough = 0.2;` },
    plastic: { bevel: true, code: `rTone = vec3(1.0 + 0.05 * (texture2D(surfTex, at / 0.2 + vRSeed).r - 0.5) * rNear + 0.05 * (texture2D(surfTex, at / 2.0 + vRSeed).g - 0.5)); rRough = 0.0;` },
    metal: { bevel: true, code: `float rA = texture2D(surfTex, vec2(at.x / 2.5, at.y / 0.09) + vRSeed).r - 0.5; rTone = vec3(1.0 + 0.16 * rA); rRough = 0.3 * rA;` },
    // grey terrazzo of the stairs
    stone: { bevel: true, code: `vec2 rP = abs(vRNormal.y) > 0.5 ? vRoom.xz : vec2(vRoom.x + vRoom.z, vRoom.y); float rA = texture2D(surfTex, rP / 0.55).r - 0.5, rB = texture2D(surfTex, rP / 0.37 + 0.3).r;
        rTone = vec3(1.0 + 0.12 * rA) + rNear * (0.22 * smoothstep(0.66, 0.74, rB) - 0.2 * smoothstep(0.34, 0.26, rB));` },
    flat: { code: '' }                                                      // pictures: only the light
};

const n = v => v.toFixed(3);
// finds the floor's plan in the texture; the three buildings stand side by side from west to east
function planCode() {
    const by = [...new Set(plans.map(p => p.k))].map(k => plans.filter(p => p.k === k)).sort((a, b) => a[0].x0 - b[0].x0);
    return by.map((fl, i) => `${i ? 'else ' : ''}${i < by.length - 1 ? `if (p.x < ${n(by[i + 1][0].x0)}) ` : ''}{
        ${fl.map((p, j) => `${j ? 'else ' : ''}${j < fl.length - 1 ? `if (p.y < ${n(p.next - 0.1)}) ` : ''}{ plan = vec4(${n(p.x0)}, ${n(p.z0)}, ${n(p.width)}, ${n(p.depth)}); row = ${n(p.row)}; base = ${n(p.base)}; lid = ${n(p.lid)}; }`).join('\n        ')}
    }`).join('\n    ');
}

function apply(mat, kind) {
    const F = FINISH[kind];
    BILSurfaces.texture();
    mat.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, { surfTex: BILSurfaces.texture(), roomMap: map, roomDay: day, roomOn: on });
        sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vRoom, vRNormal, vRLocal, vRSize;\nvarying float vRSeed;')
            .replace('#include <fog_vertex>', `#include <fog_vertex>
                mat4 rm = modelMatrix;
                #ifdef USE_INSTANCING
                    rm = modelMatrix * instanceMatrix;
                #endif
                vRoom = (rm * vec4(transformed, 1.0)).xyz;
                vRNormal = normalize(mat3(rm) * objectNormal);
                vRSize = vec3(length(rm[0].xyz), length(rm[1].xyz), length(rm[2].xyz));
                vRLocal = position * vRSize;
                vRSeed = fract(dot(rm[3].xyz, vec3(0.371, 0.713, 0.539)));`);
        sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', `#include <common>
varying vec3 vRoom, vRNormal, vRLocal, vRSize;
varying float vRSeed;
uniform sampler2D surfTex, roomMap;
uniform vec3 roomDay;
uniform float roomOn;
void roomPlan(vec3 p, out vec4 plan, out float row, out float base, out float lid) {
    ${planCode()}
}`)
            .replace('#include <color_fragment>', `#include <color_fragment>
                vec4 rPlan; float rRow, rBase, rLid;
                roomPlan(vRoom + vec3(0.0, 0.03, 0.0), rPlan, rRow, rBase, rLid);
                float up = vRoom.y - rBase, rFar = length(vViewPosition), rNear = 1.0 - smoothstep(4.0, 11.0, rFar), rRough = 0.0;
                vec3 rTone = vec3(1.0), rTilt = vec3(0.0), rFace = abs(normal_box());
                vec3 wallSide = abs(vRNormal.x) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
                vec2 wall = vec2(abs(vRNormal.x) > 0.5 ? vRoom.z : vRoom.x, vRoom.y);
                // along the grain, across it
                vec2 at = rFace.x > 0.5 ? vRLocal.zy : rFace.y > 0.5 ? vRLocal.xz : vRLocal.xy, rSpan = rFace.x > 0.5 ? vRSize.zy : rFace.y > 0.5 ? vRSize.xz : vRSize.xy;
                if (rSpan.y > rSpan.x) { at = at.yx; rSpan = rSpan.yx; }
                ${F.code}
                ${F.bevel ? `vec2 rRim = 0.5 * rSpan - abs(at); float rR = min(rRim.x, rRim.y);     // a worn edge catches the light
                rTone *= 1.0 + 0.16 * rNear * (1.0 - smoothstep(0.0, 0.007, rR));` : ''}
                diffuseColor.rgb *= max(rTone, vec3(0.0));`.replace('normal_box()', 'normalize(cross(dFdx(vRLocal), dFdy(vRLocal)) + 1e-9)'))
            .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
                roughnessFactor = clamp(roughnessFactor + rRough, 0.08, 1.0);`)
            .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
                normal = normalize(normal - (viewMatrix * vec4(rTilt, 0.0)).xyz);`)
            // instead of the same soft light everywhere: lamps and windows as counted on the plan
            .replace('#include <aomap_fragment>', `#include <aomap_fragment>
                if (roomOn > 0.0) {
                    vec2 rAt = clamp(vRoom.xz + vRNormal.xz * 0.3 - rPlan.xy, vec2(0.1), rPlan.zw - 0.1) / ${n(CELL)} + ${n(PAD)};
                    vec4 rL = texture2D(roomMap, vec2(rAt.x, rAt.y + rRow) / vec2(${n(COLS)}, ${n(ROWS)}));
                    float rUp = clamp(up / rLid, 0.0, 1.0), rLamp = rL.r * 2.55, rSky = rL.g * 2.55, rLying = smoothstep(0.5, 0.9, vRNormal.y), rOver = smoothstep(0.5, 0.9, -vRNormal.y);
                    float rStand = 1.0 - rLying - rOver;
                    // lamps shine down, their light comes back softly from the floor; daylight reaches the ceiling last
                    rLamp = rLying * rLamp * (1.0 + 0.25 * rUp) + rStand * rLamp * mix(0.82, 0.98, rUp) + rOver * mix(0.7, rLamp, 0.35) * 0.72;
                    rSky *= rLying + rStand * mix(0.95, 0.6, rUp) + rOver * 0.5;
                    float rAo = 1.0 - 0.55 * smoothstep(0.12, 0.95, rL.b);
                    rAo *= 1.0 - rStand * (0.28 * exp(-up * 5.0) + 0.2 * exp(-max(0.0, rLid - up) * 6.0));
                    rAo *= 1.0 - 0.6 * rL.a * rLying * (1.0 - smoothstep(0.03, 0.12, up));
                    rAo *= rOver > 0.5 && up < rLid - 0.3 ? 0.55 : 1.0;      // undersides of tables and shelves
                    vec3 rAll = roomOn * rAo * (vec3(0.09, 0.089, 0.087) + 0.57 * rLamp * vec3(1.04, 0.99, 0.9) + 0.85 * rSky * roomDay);
                    reflectedLight.indirectDiffuse = diffuseColor.rgb * (1.0 - metalnessFactor) * rAll;
                }`);
    };
    mat.customProgramCacheKey = () => 'room-' + kind;
    mat.extensions = { derivatives: true };
    mat.needsUpdate = true;
    return mat;
}

window.BILInterior = { setup, bake, count, apply, day, on };
})();
