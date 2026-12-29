// A "look": colours and furniture of one place in the walk, made by the AI from pupils' photos.
// Checked here before it is drawn, because it comes from outside the site.
window.BILLook = (() => {
    const HEX = /^#[0-9a-f]{6}$/i;
    const num = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);

    // place = {x0, z0, x1, z1}; item x, z are metres from its north-west corner
    // own = a look of the site itself (js/room-looks.js): it may have pictures and glass, reach into the walls and have more items
    function clean(look, place, own) {
        const W = place.x1 - place.x0, D = place.z1 - place.z0, src = look && typeof look === 'object' ? look : {}, pad = own ? 1 : 0;
        const color = c => (HEX.test(c) ? c : null);
        const items = (Array.isArray(src.items) ? src.items : []).slice(0, own ? 1000 : 400).filter(it => it && ['box', 'table', 'chair', ...(own ? ['sign', 'glass'] : [])].includes(it.type)).map(it => ({
            type: it.type, color: color(it.color) || '#c49a6c', turn: [90, 180, 270].includes(it.turn) || own ? it.turn || 0 : 0,
            x: num(it.x, 0 - pad, W + pad), z: num(it.z, 0 - pad, D + pad), y: num(it.y, 0, 5),
            w: num(it.w, 0.02, 20 + pad * 5), d: num(it.d, 0.02, 20 + pad * 5), h: num(it.h, own ? 0.001 : 0.02, own ? 12 : 5),
            ...(it.type === 'sign' && { art: it.art, flat: it.flat, back: it.back })
        }));
        return { wall: color(src.wall), floor: color(src.floor), ceiling: color(src.ceiling), keep_furniture: src.keep_furniture !== false, items };
    }

    // every item as plain boxes: x, z centre, y bottom
    function parts(items) {
        return items.flatMap(it => {
            if (it.type === 'sign' || it.type === 'glass') return [{ ...it, solid: it.type === 'glass' }];
            const { w, d, h } = it, list = [];
            const add = (dx, dz, y, pw, ph, pd, color = it.color) => {
                const [x, z] = { 0: [dx, dz], 90: [dz, -dx], 180: [-dx, -dz], 270: [-dz, dx] }[it.turn];
                const side = it.turn % 180 === 90;
                list.push({ x: it.x + x, z: it.z + z, y: it.y + y, w: side ? pd : pw, h: ph, d: side ? pw : pd, color, solid: it.type !== 'chair' });
            };
            if (it.type === 'box') add(0, 0, 0, w, h, d);
            else if (it.type === 'table') {
                add(0, 0, h - 0.04, w, 0.04, d);
                [-1, 1].forEach(a => [-1, 1].forEach(b => add(a * (w / 2 - 0.04), b * (d / 2 - 0.04), 0, 0.05, h - 0.04, 0.05, '#8d949c')));
            } else {
                add(0, 0, h / 2, w, 0.05, d);                              // the person faces +z, the back is behind them
                add(0, -d / 2 + 0.025, h / 2, w, h / 2, 0.05);
                [-1, 1].forEach(a => [-1, 1].forEach(b => add(a * (w / 2 - 0.03), b * (d / 2 - 0.03), 0, 0.03, h / 2, 0.03, '#8d949c')));
            }
            return list;
        });
    }
    // looks shown to every visitor, from the Lyceum Life database (its row level security decides); the key is the public one
    const API = window.BIL_WALK_API || 'https://tsaqxuutacgbeaaqzivv.supabase.co';
    const KEY = 'sb_publishable_X1YnKHhoBgRMr-hFxN7zWA_lgvKIgL5';
    const published = () => fetch(API + '/rest/v1/walk_looks?select=place,look&status=eq.published', { headers: { apikey: KEY } })
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    return { clean, parts, published, API, KEY };
})();
