/*
 * Surface detail for the 3D campus: grain, stains, cracks, patches and panel joints.
 * One generated texture is laid by world position (metres), so no model needs its own UVs.
 * Switch off with ?off=textures in the address.
 */
(function () {
'use strict';

const S = 512;

// Small seeded generator: every visitor sees the same cracks
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Smooth noise that repeats seamlessly; `cells` = lattice cells across the texture
function noise(cells, octaves) {
    const out = new Float32Array(S * S);
    let amp = 0.5;
    for (let o = 0; o < octaves; o++, cells *= 2, amp /= 2) {
        const g = Float32Array.from({ length: cells * cells }, rnd);
        const ease = t => t * t * (3 - 2 * t);
        for (let y = 0; y < S; y++) {
            const fy = y / S * cells, y0 = Math.floor(fy), ty = ease(fy - y0), r0 = y0 * cells, r1 = (y0 + 1) % cells * cells;
            for (let x = 0; x < S; x++) {
                const fx = x / S * cells, x0 = Math.floor(fx), tx = ease(fx - x0), x1 = (x0 + 1) % cells;
                const a = g[r0 + x0] + (g[r0 + x1] - g[r0 + x0]) * tx, b = g[r1 + x0] + (g[r1 + x1] - g[r1 + x0]) * tx;
                out[y * S + x] += amp * (a + (b - a) * ty);
            }
        }
    }
    return out;
}

// Runs a drawing on a black canvas nine times, so it wraps over the edges; returns its red channel
function drawn(paint) {
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const x = c.getContext('2d'), start = seed;
    x.fillStyle = '#000'; x.fillRect(0, 0, S, S);
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        seed = start;
        x.setTransform(1, 0, 0, 1, ox, oy);
        paint(x);
    }
    return x.getImageData(0, 0, S, S).data;
}

function crack(x, px, py, a, steps, width) {
    x.lineWidth = width;
    x.beginPath(); x.moveTo(px, py);
    const forks = [];
    for (let i = 0; i < steps; i++) {
        a += (rnd() - 0.5) * 1.1;
        px += Math.cos(a) * 9; py += Math.sin(a) * 9;
        x.lineTo(px, py);
        if (rnd() < 0.12) forks.push([px, py, a + (rnd() < 0.5 ? 0.9 : -0.9)]);
    }
    x.stroke();
    if (width > 0.8) forks.forEach(([fx, fy, fa]) => crack(x, fx, fy, fa, steps >> 1, width * 0.6));
}

// R grain, G large stains, B cracks, A repair patches
function detailTexture() {
    const grain = noise(128, 2), stain = noise(4, 5);
    const cracks = drawn(x => {
        x.strokeStyle = '#fff'; x.lineJoin = 'round';
        for (let i = 0; i < 7; i++) crack(x, rnd() * S, rnd() * S, rnd() * 6.3, 30, 1.6);
    });
    const patches = drawn(x => {
        for (let i = 0; i < 6; i++) {
            const r = [rnd() * S, rnd() * S, 24 + rnd() * 60, 18 + rnd() * 34];
            x.fillStyle = '#808080'; x.fillRect(...r);
            x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.strokeRect(...r);
        }
    });
    const d = new Uint8Array(S * S * 4);
    for (let i = 0; i < S * S; i++) {
        d[i * 4] = 255 * grain[i] / 0.75;
        d[i * 4 + 1] = 255 * stain[i];
        d[i * 4 + 2] = cracks[i * 4];
        d[i * 4 + 3] = patches[i * 4];
    }
    const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
}

// grain/stain/crack/patch = strength 0..1; joint = [panel width, panel height, joint width] in metres;
// bump = relief of the grain (stones about 2 cm), only for level surfaces;
// wet = how much of the surface puddles can cover in the rain;
// flat = always seen from above (ground, roofs), otherwise the projection follows the wall
// Wall cracks stay barely visible on purpose: the buildings are clad and in good repair.
const KINDS = {
    asphalt:  { flat: true, wet: 1, bump: 2.2, grain: 0.55, stain: 0.7, crack: 0.3, patch: 0.3 },
    concrete: { wet: 0.4, bump: 0.8, grain: 0.25, stain: 0.4, crack: 0.25, joint: [1, 1, 0.02] },
    ground:   { flat: true, bump: 2.2, grain: 0.5, stain: 0.75 },
    roof:     { flat: true, grain: 0.2, stain: 0.45 },
    panel:    { grain: 0.06, stain: 0.2, joint: [1, 0.3, 0.014] },  // facade cassettes, measured on images/gallery/school.jpg
    siding:   { grain: 0.05, stain: 0.18, joint: [6, 0.17, 0.01] },  // long horizontal boards of the dormitory
    ribbed:   { grain: 0.05, stain: 0.15, joint: [0.2, 6, 0.012] },  // upright ribs of its porch
    boards:   { flat: true, grain: 0.1, stain: 0.12, joint: [0.2, 1.8, 0.004] },  // light laminate of the lyceum's rooms
    tiles:    { flat: true, grain: 0.04, stain: 0.04, joint: [0.6, 0.6, 0.014] },  // hung ceiling
    plaster:  { grain: 0.12, stain: 0.4, crack: 0.06 }
};

let detail = null;
const texture = () => (detail = detail || { value: detailTexture() });
// Shared by every material: rain turns wet from 0 to 1, sky is what puddles mirror
// when there is no mirror picture (surfMirror, the scene seen from below the ground), time moves the drop rings
const rain = { surfWet: { value: 0 }, surfSky: { value: new THREE.Color() }, surfTime: { value: 0 },
    surfMirror: { value: null }, surfMirrorOn: { value: 0 }, surfScreen: { value: new THREE.Vector2(1, 1) } };

function apply(mat, kind, relief) {
    const k = KINDS[kind], n = v => v.toFixed(4);
    texture();
    mat.onBeforeCompile = sh => {
        sh.uniforms.surfTex = detail;
        if (k.wet) Object.assign(sh.uniforms, rain);
        sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec2 vSurf;')
            .replace('#include <fog_vertex>', `#include <fog_vertex>
                mat4 sm = modelMatrix;
                #ifdef USE_INSTANCING
                    sm = modelMatrix * instanceMatrix;
                #endif
                vec3 sp = (sm * vec4(transformed, 1.0)).xyz, sn = abs(normalize(mat3(sm) * objectNormal));
                vSurf = ${k.flat ? 'sp.xz' : 'sn.y > 0.7 ? sp.xz : sn.x > sn.z ? sp.zy : sp.xy'};`);
        sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec2 vSurf;\nuniform sampler2D surfTex;' + (k.wet ? '\nuniform float surfWet, surfTime, surfMirrorOn;\nuniform vec3 surfSky;\nuniform vec2 surfScreen;\nuniform sampler2D surfMirror;' : ''))
            .replace('#include <color_fragment>', `#include <color_fragment>
                float sGrain = texture2D(surfTex, vSurf / 2.3).r - 0.5;
                float sStain = texture2D(surfTex, vSurf / ${k.flat ? '31.0' : 'vec2(9.0, 26.0)'}).g - 0.5;
                float sTone = 1.0 + ${n(k.grain)} * sGrain + ${n(k.stain)} * sStain;
                ${k.crack ? `sTone *= 1.0 - ${n(k.crack)} * texture2D(surfTex, vSurf.yx / 19.0).b;` : ''}
                ${k.patch ? `sTone *= 1.0 - ${n(k.patch)} * texture2D(surfTex, vSurf / 43.0).a;` : ''}
                ${k.joint ? `vec2 sSize = vec2(${n(k.joint[0])}, ${n(k.joint[1])}), sCell = vSurf / sSize;
                vec2 sDist = (0.5 - abs(fract(sCell) - 0.5)) * sSize, sPx = max(fwidth(vSurf), vec2(1e-4));
                vec2 sLine = (1.0 - smoothstep(vec2(0.0), sPx + ${n(k.joint[2])}, sDist)) * min(vec2(1.0), ${n(k.joint[2])} / sPx);
                float sId = fract(sin(dot(floor(sCell), vec2(12.99, 78.23))) * 43758.5);
                sTone *= (1.0 - 0.45 * max(sLine.x, sLine.y)) * (0.96 + 0.08 * sId);` : ''}
                ${k.wet ? `float sPuddle = 0.0;
                if (surfWet > 0.0) {
                    float sDeep = texture2D(surfTex, vSurf.yx / 27.0 + 0.37).g + 0.12 * sGrain;
                    sPuddle = surfWet * ${n(k.wet)} * smoothstep(0.53, 0.6, sDeep);
                    sTone *= mix(1.0, 0.62, surfWet) * mix(1.0, 0.55, sPuddle);
                }` : ''}
                diffuseColor.rgb *= sTone;`)
            .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
                roughnessFactor = clamp(roughnessFactor + 0.25 * sGrain + 0.3 * sStain, 0.05, 1.0);
                ${k.wet ? 'roughnessFactor = mix(mix(roughnessFactor, 0.4, surfWet), 0.04, sPuddle);' : ''}`);
        // The slope of the grain tilts the normal; far away the mipmaps even it out by themselves
        if (relief && k.bump) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
                vec2 sSlope = vec2(texture2D(surfTex, (vSurf + vec2(0.009, 0.0)) / 2.3).r, texture2D(surfTex, (vSurf + vec2(0.0, 0.009)) / 2.3).r) - 0.5 - sGrain;
                float sLevel = smoothstep(0.7, 0.9, dot(normal, viewMatrix[1].xyz));
                normal = normalize(normal - ${n(k.bump)} * ${k.wet ? '(1.0 - sPuddle) * ' : ''}sLevel * (viewMatrix * vec4(sSlope.x, 0.0, sSlope.y, 0.0)).xyz);`);
        // Rings from falling drops, and the sky mirrored more strongly the flatter you look (Fresnel)
        if (k.wet) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
                if (surfWet > 0.0) {
                    vec2 sDrop = vSurf / 0.45, sAt = floor(sDrop);
                    float sRnd = fract(sin(dot(sAt, vec2(12.99, 78.23))) * 43758.5), sAge = fract(surfTime * 0.9 + sRnd);
                    vec2 sOff = fract(sDrop) - 0.5 - 0.2 * vec2(cos(sRnd * 40.0), sin(sRnd * 40.0));
                    float sR = length(sOff), sNear = 1.0 - smoothstep(20.0, 45.0, length(vViewPosition));
                    float sRing = sNear * (1.0 - sAge) * sPuddle * sin(clamp((sR - sAge * 0.3) * 50.0, -3.14, 3.14));
                    normal = normalize(normal + 0.5 * sRing * (viewMatrix * vec4(sOff.x, 0.0, sOff.y, 0.0)).xyz / max(sR, 0.02));
                    float sFres = 0.03 + 0.97 * pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 5.0);
                    vec3 sSeen = surfSky;
                    if (surfMirrorOn > 0.0) {   // the picture is flipped left to right; damp asphalt blurs it, water ripples it
                        vec2 sUv = gl_FragCoord.xy / surfScreen;
                        sUv = vec2(1.0 - sUv.x, sUv.y) + (0.03 * sRing + 0.012 * sGrain * (1.0 - sPuddle)) * vec2(1.0, 1.6);
                        sSeen = pow(texture2D(surfMirror, sUv, 4.0 * (1.0 - sPuddle)).rgb, vec3(2.2));
                    }
                    totalEmissiveRadiance += sSeen * sFres * (0.15 * surfWet + 0.85 * sPuddle);
                }`);
    };
    mat.customProgramCacheKey = () => 'surface-' + kind;
    mat.extensions = { derivatives: true };  // fwidth on WebGL 1
    mat.needsUpdate = true;
}

window.BILSurfaces = { apply, rain, texture };
})();
