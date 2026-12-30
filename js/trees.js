/*
 * Trees of the 3D campus: spruces, birches and broad-leaved trees.
 * Trunk and boughs are real geometry; leaves and needles are drawn on canvases and hung on them as small cut-out cards.
 * A few shapes are shared by all trees (instancing), so the whole grove costs a handful of draw calls.
 * Two versions: full for computers, light (fewer, larger cards) for phones.
 */
(function () {
'use strict';

// Small seeded generator: every visitor sees the same trees
let seed = 5;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const between = (a, b) => a + (b - a) * rnd();
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

// ---------------------------------------------------------------- pictures
function picture(w, h, paint, repeat) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    paint(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    else t.premultiplyAlpha = true;         // no dark rims around the leaves in the smaller mipmaps
    return t;
}
const grey = v => `rgb(${v * 255 | 0},${v * 255 | 0},${v * 255 | 0})`;

// a spray of leaves, in greys: the season gives the colour
const leaves = (count, len, wide) => picture(256, 256, (x, w) => {
    x.strokeStyle = grey(0.35); x.lineWidth = 2;
    const ends = [];
    for (let i = 0; i < 9; i++) {
        const a = i / 9 * 6.28 + rnd() * 0.5, r = w * between(0.28, 0.4);
        x.beginPath(); x.moveTo(w / 2, w / 2);
        x.quadraticCurveTo(w / 2 + Math.cos(a + 0.4) * r * 0.6, w / 2 + Math.sin(a + 0.4) * r * 0.6, w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r);
        x.stroke();
        ends.push([a, r]);
    }
    for (let i = 0; i < count; i++) {
        const [a, r] = ends[i % 9], k = Math.sqrt(rnd()) * 1.08, l = len * between(0.75, 1.2), tone = 0.55 + 0.4 * i / count + between(-0.08, 0.08);
        x.save();
        x.translate(w / 2 + Math.cos(a) * r * k + between(-15, 15), w / 2 + Math.sin(a) * r * k + between(-15, 15));
        x.rotate(a + between(-1.3, 1.3));
        x.fillStyle = grey(tone);
        x.beginPath(); x.moveTo(-l / 2, 0);
        x.quadraticCurveTo(-l * 0.1, -l * wide, l / 2, 0); x.quadraticCurveTo(-l * 0.1, l * wide, -l / 2, 0); x.fill();
        x.strokeStyle = grey(tone * 0.8); x.lineWidth = 0.8;
        x.beginPath(); x.moveTo(-l / 2, 0); x.lineTo(l / 2, 0); x.stroke();
        x.restore();
    }
});

// a spruce bough from above: the stem runs along the picture, needles on every twig; `snowy` lays snow on it
const bough = snowy => picture(512, 256, (x, w, h) => {
    const start = seed;
    seed = 77;                              // the same bough with and without snow
    x.lineCap = 'round';
    const needles = (x0, y0, x1, y1, size) => {
        const n = Math.hypot(x1 - x0, y1 - y0) / 2.2, a = Math.atan2(y1 - y0, x1 - x0);
        x.lineWidth = 2; x.strokeStyle = '#4d3b2a';
        x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
        for (let i = 0; i <= n; i++) for (const side of [-1, 1]) {
            const t = i / n, px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t, b = a + side * between(0.5, 0.95), l = size * between(0.75, 1.15) * (1 - 0.35 * t);
            const g = between(0.75, 1.15) * (0.8 + 0.35 * t);       // young tips are lighter
            x.strokeStyle = `rgb(${58 * g | 0},${92 * g | 0},${58 * g | 0})`; x.lineWidth = 1.7;
            x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); x.stroke();
        }
    };
    const twigs = [];
    for (let i = 0; i < 17; i++) for (const side of [-1, 1]) {
        const t = 0.03 + i / 17 * 0.9 + rnd() * 0.02, l = h * 0.5 * Math.min(1, 0.55 + t * 1.6) * (1 - t * 0.72) * between(0.85, 1.05), a = side * between(0.75, 1);
        twigs.push([w * t, h / 2, Math.min(w - 12, w * t + Math.cos(a) * l), h / 2 + Math.sin(a) * l]);
    }
    twigs.forEach(t => needles(...t, 17));
    needles(2, h / 2, w - 20, h / 2, 18);
    if (snowy) {
        x.globalCompositeOperation = 'source-atop';         // only on the needles
        [...twigs, [0, h / 2, w - 30, h / 2]].forEach(([x0, y0, x1, y1]) => {
            for (let i = 0; i < 5; i++) {
                const t = rnd() * 0.95, r = between(4, 10);
                x.fillStyle = `rgba(240,245,252,${between(0.5, 0.95)})`;
                x.beginPath(); x.ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r * 1.5, r * 0.8, Math.atan2(y1 - y0, x1 - x0), 0, 6.3); x.fill();
            }
        });
    }
    seed = start;
});

// bark in greys, multiplied by the colour of the trunk: upright furrows, or the dark dashes of a birch
const bark = birch => picture(128, 256, (x, w, h) => {
    x.fillStyle = grey(birch ? 0.96 : 0.8); x.fillRect(0, 0, w, h);
    for (let i = 0; i < (birch ? 60 : 420); i++) {
        const px = rnd() * w, py = rnd() * h, l = birch ? between(4, rnd() < 0.2 ? 46 : 16) : between(14, 60);
        x.fillStyle = birch ? grey(between(0.12, 0.5)) : `rgba(${rnd() < 0.6 ? '30,24,20' : '255,250,240'},${between(0.1, 0.35)})`;
        for (const o of [0, -w]) for (const q of [0, -h]) birch ? x.fillRect(px + o, py + q, l, between(1, 4)) : x.fillRect(px + o, py + q, between(1, 3.5), l);
    }
}, true);

// ---------------------------------------------------------------- geometry
const shape = () => ({ position: [], normal: [], uv: [], color: [] });
function vertex(s, p, n, u, v, c) { s.position.push(p.x, p.y, p.z); s.normal.push(n.x, n.y, n.z); s.uv.push(u, v); s.color.push(c[0], c[1], c[2]); }
function finish(s) {
    const g = new THREE.BufferGeometry();
    for (const k in s) g.setAttribute(k, new THREE.Float32BufferAttribute(s[k], k === 'uv' ? 2 : 3));
    return g;
}

// a round limb along the points, thinning from r0 to r1; tone(y) = colour at that height
function limb(s, pts, r0, r1, sides, tone) {
    const rings = pts.map((p, i) => {
        const dir = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
        const a = Math.abs(dir.y) > 0.9 ? V(1, 0, 0) : UP, e1 = a.clone().cross(dir).normalize(), e2 = dir.clone().cross(e1);
        const r = r0 + (r1 - r0) * i / (pts.length - 1);
        return Array.from({ length: sides + 1 }, (_, k) => {
            const t = k / sides * Math.PI * 2, n = e1.clone().multiplyScalar(Math.cos(t)).addScaledVector(e2, Math.sin(t));
            return [p.clone().addScaledVector(n, r), n, k / sides, p.y / 1.6, tone(p.y)];
        });
    });
    for (let i = 1; i < rings.length; i++) for (let k = 0; k < sides; k++)
        for (const v of [rings[i - 1][k], rings[i - 1][k + 1], rings[i][k + 1], rings[i - 1][k], rings[i][k + 1], rings[i][k]]) vertex(s, ...v);
}

const LIME = 0.9, LIME_TONE = [0.93, 0.93, 0.9];           // whitewashed foot, as on the campus

// Trunk with three orders of boughs; leaf cards sit on the finest ones. About 3.6 m to the top of the trunk, 7 m with the crown
function leafy(birch, light) {
    const wood = shape(), crown = shape(), tips = [];
    const skin = birch ? [0.86, 0.85, 0.82] : [0.2, 0.15, 0.115], twig = birch ? [0.16, 0.11, 0.1] : skin;
    const grow = (from, dir, len, r, level) => {
        const side = V(between(-1, 1), between(-0.3, 0.6), between(-1, 1)).multiplyScalar(level ? len * 0.09 : 0.07);
        const mid = from.clone().addScaledVector(dir, len * 0.5).add(side), end = from.clone().addScaledVector(dir, len);
        const tone = () => level < 2 ? skin : twig;
        if (level) limb(wood, level < 3 ? [from, mid, end] : [from, end], r, r * 0.55, level === 1 ? 5 : 3, tone);
        else {
            limb(wood, [from, V(0, LIME, 0)], r * 1.25, r * 1.08, 8, () => LIME_TONE);
            limb(wood, [V(0, LIME, 0), mid, end], r * 1.06, r * 0.55, 8, tone);
        }
        if (level >= 2) tips.push(end, mid);
        if (level === 3) return;
        const n = level ? 4 : birch ? 9 : 8;
        for (let i = 0; i < n; i++) {
            const t = level ? 0.45 + 0.55 * i / (n - 1) : 0.52 + 0.48 * i / (n - 1), a = i * 2.4 + rnd() * 0.8, lean = level ? between(0.5, 0.95) : between(0.7, 1.15) * (birch ? 0.75 : 1) * (1.15 - 0.5 * i / n);
            const out = V(Math.cos(a), 0.1, Math.sin(a)).multiplyScalar(lean), at = t < 0.5 ? from.clone().lerp(mid, t * 2) : mid.clone().lerp(end, t * 2 - 1);
            grow(at, dir.clone().add(out).normalize(), len * (level ? 0.6 : 0.56) * between(0.85, 1.15), r * (level ? 0.5 : 0.48), level + 1);
        }
    };
    grow(V(0, 0, 0), UP.clone(), birch ? 4.2 : 3.6, birch ? 0.13 : 0.18, 0);

    const box = new THREE.Box3().setFromPoints(tips), mid = box.getCenter(V(0, 0, 0)), half = box.getSize(V(0, 0, 0)).multiplyScalar(0.5);
    const every = light ? 3 : 1, size = (birch ? 0.8 : 0.95) * (light ? 1.65 : 1);
    tips.forEach((tip, i) => {
        if (i % every) return;
        const p = tip.clone().add(V(between(-0.2, 0.2), between(-0.15, 0.2), between(-0.2, 0.2)));
        const out = p.clone().sub(mid).divide(half), deep = Math.min(1, out.length());          // 0 in the middle of the crown, 1 at its edge
        const face = V(between(-1, 1), between(-0.4, 1), between(-1, 1)).normalize(), e1 = face.clone().cross(UP).normalize(), e2 = face.clone().cross(e1);
        const turn = rnd() * 6.3, a = e1.clone().multiplyScalar(Math.cos(turn)).addScaledVector(e2, Math.sin(turn)), b = face.clone().cross(a), s = size * between(0.75, 1.2) / 2;
        const shade = (0.5 + 0.5 * deep * deep) * (0.82 + 0.18 * THREE.MathUtils.clamp(out.y, -1, 1)) * between(0.88, 1.12), c = [shade, shade, shade];
        const corner = (u, v) => {
            const q = p.clone().addScaledVector(a, u * s).addScaledVector(b, v * s);
            vertex(crown, q, q.clone().sub(mid).divide(half).normalize().add(V(0, 0.25, 0)).addScaledVector(face, 0.3).normalize(), (u + 1) / 2, (v + 1) / 2, c);
        };
        [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(k => corner(...k));
    });
    return { wood: finish(wood), crown: finish(crown) };
}

// Spruce 8.2 m high: whorls of drooping boughs, each a card folded along its stem like a low roof
function spruce(light) {
    const wood = shape(), crown = shape(), H = 8.2, LOW = 0.9, bend = light ? 2 : 3;
    limb(wood, [V(0, 0, 0), V(0, 0.5, 0), V(0, H - 0.3, 0)], 0.2, 0.02, light ? 5 : 8, () => [0.17, 0.125, 0.1]);
    const branch = (y, a, len, drop, wide) => {
        const out = V(Math.cos(a), 0, Math.sin(a)), across = V(-out.z, 0, out.x), rows = [];
        for (let i = 0; i <= bend; i++) {
            const t = i / bend, at = V(0, y, 0).addScaledVector(out, len * t);
            at.y += -drop * len * Math.sin(t * 2.2) + len * 0.1 * t * t;                   // droops, the tip lifts again
            const w = wide * len * 0.5, shade = 0.34 + 0.66 * Math.pow(t, 0.8), c = [shade, shade, shade];
            rows.push([-1, 0, 1].map(k => [at.clone().addScaledVector(across, k * w).add(V(0, k ? -w * 0.62 : 0, 0)),
                out.clone().multiplyScalar(0.75).add(V(0, 0.65, 0)).addScaledVector(across, k * 0.55).normalize(), t, (k + 1) / 2, c]));
        }
        for (let i = 1; i <= bend; i++) for (const k of [0, 1])
            for (const v of [rows[i - 1][k], rows[i][k], rows[i][k + 1], rows[i - 1][k], rows[i][k + 1], rows[i - 1][k + 1]]) vertex(crown, ...v);
    };
    const whorls = light ? 13 : 27;
    for (let i = 0; i < whorls; i++) {
        const t = i / (whorls - 1), y = LOW + (H - LOW - 0.35) * Math.pow(t, 0.85), len = 0.36 + 2.05 * Math.pow(1 - t, 0.85), n = Math.round((light ? 6 : 7) + (light ? 1 : 3) * (1 - t));
        for (let k = 0; k < n; k++) branch(y + between(-0.12, 0.12), i * 2.4 + (k + between(-0.2, 0.2)) / n * 6.283, len * between(0.8, 1.12), 0.42 - 0.62 * t, (light ? 0.85 : 0.62) + 0.35 * t);
    }
    for (let k = 0; k < 4; k++) branch(H - 0.5, k * 1.57, 0.4, -1.1, 0.7);                 // leader
    return { wood: finish(wood), crown: finish(crown) };
}

// ---------------------------------------------------------------- materials
// Cards: both sides are lit alike, the picture keeps its brightness and its edges in the distance
function foliage(mat, map) {
    Object.assign(mat, { map, side: THREE.DoubleSide, alphaTest: 0.45, vertexColors: true, roughness: 0.85, extensions: { derivatives: true } });
    mat.onBeforeCompile = sh => {
        sh.fragmentShader = sh.fragmentShader
            .replace('#include <map_fragment>', `vec4 leaf = texture2D(map, vUv);
                diffuseColor.rgb *= pow(leaf.rgb / max(leaf.a, 0.01), vec3(2.0));
                vec2 leafPx = vec2(${map.image.width}.0, ${map.image.height}.0) * max(length(dFdx(vUv)), length(dFdy(vUv)));
                diffuseColor.a *= leaf.a * (1.0 + 0.25 * max(0.0, log2(max(leafPx.x, leafPx.y))));`)
            .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize(vNormal);\nvec3 geometryNormal = normal;');
    };
    mat.customProgramCacheKey = () => 'foliage-' + map.image.width;
    return mat;
}

// at: { spruce, birch, broad } = lists of [x, z, size]; returns all meshes, those of the crowns that fall in winter, and a switch for the snow
function build(scene, mats, at, light) {
    const map = { spruce: bough(false), broad: leaves(150, 34, 0.42), birch: leaves(230, 22, 0.5) }, snowy = bough(true);
    foliage(mats.pineLeaves, map.spruce);
    foliage(mats.bushGreen, map.broad);
    foliage(mats.treeLeaves, map.birch);
    Object.assign(mats.treeTrunk, { map: bark(false), vertexColors: true });
    Object.assign(mats.birchTrunk, { map: bark(true), vertexColors: true });
    const kinds = {
        spruce: [() => spruce(light), 2, mats.treeTrunk, mats.pineLeaves],
        birch: [() => leafy(true, light), 2, mats.birchTrunk, mats.treeLeaves],
        broad: [() => leafy(false, light), 3, mats.treeTrunk, mats.bushGreen]
    };
    const bare = [], all = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), tint = new THREE.Color();
    for (const [kind, [make, shapes, trunkMat, leafMat]] of Object.entries(kinds)) for (let k = 0; k < shapes; k++) {
        const { wood, crown } = make(), own = at[kind].filter((_, i) => i % shapes === k);
        if (!own.length) continue;
        const meshes = [new THREE.InstancedMesh(wood, trunkMat, own.length), new THREE.InstancedMesh(crown, leafMat, own.length)];
        own.forEach(([x, z, size], i) => {
            M.compose(V(x, 0, z), Q.setFromAxisAngle(UP, rnd() * 6.283), V(size, size * between(0.93, 1.1), size));
            meshes.forEach(m => m.setMatrixAt(i, M));
            const l = between(0.82, 1.12);
            meshes[1].setColorAt(i, tint.setRGB(l * between(0.88, 1.16), l, l * between(0.8, 1.05)));     // no two trees are quite the same green
        });
        meshes.forEach(m => { m.castShadow = true; m.frustumCulled = false; scene.add(m); });              // its bounds know only one tree
        meshes[1].customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: map[kind], alphaTest: 0.45, side: THREE.DoubleSide });
        if (kind !== 'spruce') bare.push(meshes[1]);
        all.push(...meshes);
    }
    return { all, crowns: bare, snow(on) { mats.pineLeaves.map = on ? snowy : map.spruce; } };
}

window.BILTrees = { build };
})();
