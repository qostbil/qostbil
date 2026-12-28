// The dormitory inside: rooms, walls, doors, windows and furniture of its five floors, from the plan the user approved on Dec 28
// (their own drawing and notes). Adds the building 'dormitory' to BIL_FLOORS (js/floors.js) and its names to BIL_ROOM_NAMES.
// Metres from the building centre: x east, z south (the avenue). Rooms 1-24 look at the avenue, 25-46 at the yard, west to east.
// Guesses: exact wall places, the doors to the corridor, which of the wet rooms is which, furniture the notes do not name.
window.BILDorm = (() => {
    const W = 78, D = 16, OUT = 0.5, COR = 1, INN = 0.3, HALF = 0.08;     // outer wall, half the corridor, corridor wall, half a partition
    const P = 3.16, X = Array.from({ length: 21 }, (_, i) => -31.81 + P * i), XW = -W / 2 + OUT, XE = W / 2 - OUT, W1 = -35, E1 = 34.8;
    const FLOORS = [1, 2, 3, 4, 5], num = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

    // kind of room -> its name
    const NAMES = {
        bed: 'Тұрғын бөлме', staff: 'Тәрбиешілер бөлмесі', cook: 'Ас бөлме', tea: 'Шай бөлмесі', wc: 'Дәретхана', wash: 'Жуынатын бөлме',
        shower: 'Душ бөлмесі', laundry: 'Кір жуатын бөлме', stair: 'Баспалдақ', hall: 'Дәліз', empty: 'Бос бөлме', med: 'Медпункт', store: 'Қойма',
        camera: 'Камера бөлмесі', olymp: 'Олимпиада бөлмесі', linen: 'Ақкиім бөлмесі', media: 'Медиа бөлмесі', boss: 'Жатақхана директоры', fitness: 'Тренажер залы'
    };
    const WET = { 1: 'shower', 2: 'wash', 23: 'wash', 24: 'wc', 25: 'wc', 26: 'laundry', 45: 'laundry', 46: 'shower' };
    const KINDS = { 6: 'staff', 30: 'staff', 27: 'cook', 28: 'tea', 34: 'tea', 31: 'stair', 40: 'stair', ...WET };
    const GROUND = {
        ...KINDS, ...Object.fromEntries([5, 6, 7, 8, 9, 22, 27, 28, 29, 30, 35, 44].map(n => [n, 'empty'])), ...Object.fromEntries([...num(17, 21), 39, 41, 42, 43].map(n => [n, 'olymp'])),
        3: 'med', 4: 'med', 10: 'store', 11: 'store', 12: 'camera', 13: 'hall', 32: 'linen', 33: 'tea', 36: 'fitness'
    };

    // rooms of one floor: [first number, last number, kind, x0, x1, side], from wall axis to wall axis
    function layout(f) {
        const kinds = f === 1 ? GROUND : f === 5 ? { ...KINDS, 22: 'cook', 43: 'tea' } : KINDS, out = [];
        const row = (side, bay, ...groups) => groups.forEach(([a, b = a, kind = kinds[a] || 'bed', bays = b - a + 1]) => { out.push([a, b, kind, X[bay], X[bay + bays], side]); bay += bays; });
        const one = (a, b) => num(a, b).map(n => [n]);
        if (f === 1) {
            row('S', 0, ...one(3, 12), [13, 16], ...one(17, 22));
            row('N', 0, ...one(27, 32), [33, 34], [35], [0, 0, 'media'], [0, 0, 'boss'], [36, 38], ...one(39, 44));
        } else {
            row('S', 0, ...one(3, 22));
            row('N', 0, [27], [28, 29], ...one(30, 33), [34, 35], [0, 0, 'hall', 2], ...(f === 5 ? [...one(36, 42), [43, 44]] : one(36, 44)));
        }
        [[1, XW - HALF, W1, 'S'], [2, W1, X[0], 'S'], [23, X[20], E1, 'S'], [24, E1, XE + HALF, 'S'], [25, XW - HALF, W1, 'N'], [26, W1, X[0], 'N'], [45, X[20], E1, 'N'], [46, E1, XE + HALF, 'N']]
            .forEach(([n, x0, x1, side]) => out.push([n, n, WET[n], x0, x1, side]));
        return out.map(([a, b, kind, x0, x1, side]) => ({ a, b, kind, side, f, x0: x0 + HALF, x1: x1 - HALF, z0: side === 'S' ? COR + INN : OUT - D / 2, z1: side === 'S' ? D / 2 - OUT : -COR - INN }));
    }

    // windows of the long walls [x of the middle, width] and of both end walls [z of the middle, width]
    const PORCH = 1.4, BAYS = X.slice(0, 20).map(x => x + P / 2), STAIR_X = [BAYS[4], BAYS[15]], END = [[0, 1.4], [2.6, 1.4]];
    const windows = f => ({
        S: [[-33.77, 1.4], ...BAYS.map(x => [x, 2]), [33.58, 1.4]].filter(([x]) => f > 1 || Math.abs(x - PORCH) > 6)           // the porch stands before three of them,
            .map(([x, w]) => (f === 1 && Math.abs(x - PORCH) < 7 ? [x + Math.sign(x - PORCH) * 0.15, 1.7] : [x, w])),      // and its sides touch the next two
        N: [[-36.75, 1.4], [-33.4, 2], ...BAYS.map(x => [x, 2]), [33.1, 2], [36.65, 1.4]].filter(([x]) => f > 1 || !STAIR_X.includes(x)),    // rear doors
        W: END, E: END
    });
    const DOOR = [PORCH - 0.9, 1.8];                             // the way in from the porch: x, width

    // pieces of a..b that the holes [start, length] leave
    const solid = (a, b, holes) => [...holes].sort((p, q) => p[0] - q[0]).concat([[b, 0]]).reduce(([list, from], [s, l]) => [s - from > 0.01 ? [...list, [from, s - from]] : list, Math.max(from, s + l)], [[], a])[0];
    const r2 = v => Math.round(v * 100) / 100, names = {}, rooms = {};

    function plan(f) {
        const list = layout(f), win = windows(f), walls = [], wins = [], doors = [];
        ['N', 'S', 'W', 'E'].forEach(s => {
            const long = s === 'N' || s === 'S', len = long ? W / 2 : D / 2 - OUT, at = { N: -D / 2, S: D / 2 - OUT, W: -W / 2, E: XE }[s];
            const put = ([a, l]) => (long ? [a, at, l, OUT] : [at, a, OUT, l]), holes = win[s].map(([m, w]) => [m - w / 2, w]);
            holes.forEach(h => wins.push([...put(h).map(r2), s]));
            if (s === 'S' && f === 1) { holes.push(DOOR); doors.push(put([DOOR[0], DOOR[1] / 2]), put([PORCH, DOOR[1] / 2])); }
            solid(-len, len, holes).forEach(h => walls.push(put(h)));
        });
        ['N', 'S'].forEach(side => {
            const row = list.filter(r => r.side === side).sort((p, q) => p.x0 - q.x0), z = side === 'S' ? COR : -COR - INN, holes = [];
            row.forEach((r, i) => {
                const next = row[i + 1], inner = [1, 24, 25, 46].includes(r.a), m = (r.x0 + r.x1) / 2, w = r.x1 - r.x0 > 4 ? 1.3 : 0.9;
                if (r.kind === 'hall' || r.kind === 'stair') holes.push([r.x0, r.x1 - r.x0]);
                else if (!inner) { holes.push([m - w / 2, w]); doors.push([m - w / 2, z, w, INN]); }
                if (!next) return;
                const through = inner || [24, 46].includes(next.a), mid = (r.z0 + r.z1) / 2;       // a corner room is entered through its neighbour
                solid(r.z0, r.z1, through ? [[mid - 0.45, 0.9]] : []).forEach(([a, l]) => walls.push([r.x1, a, 2 * HALF, l]));
                if (through) doors.push([r.x1, mid - 0.45, 2 * HALF, 0.9]);
            });
            solid(XW, XE, holes).forEach(([a, l]) => walls.push([a, z, l, INN]));
        });
        const out = list.map(r => {
            const cols = Math.floor((r.x1 - r.x0) / 0.5), n = r.a ? num(r.a, r.b).join('+') : '', id = 'D' + f + '-' + (n.replace(/\+/g, '-') || r.kind), rows = 12;
            names[id] = (n && !['hall', 'stair', 'wc'].includes(r.kind) ? n + ' · ' : '') + NAMES[r.kind];
            // in the lists bedrooms and empty rooms go by their number
            const label = r.kind === 'bed' || r.kind === 'empty' ? n : null;
            rooms[id] = r;
            return {
                id, no: n, label, x: r2((r.x0 + r.x1) / 2), z: (r.z0 + r.z1) / 2, area: r2((r.x1 - r.x0) * (r.z1 - r.z0)),
                g: [(r.x0 + r.x1 - cols * 0.5) / 2, (r.z0 + r.z1 - rows * 0.5) / 2, cols, 'f'.repeat(Math.ceil(cols * rows / 4))]
            };
        });
        return { walls: walls.map(w => w.map(r2)), windows: wins, doors: doors.map(d => d.map(r2)), rooms: out };
    }

    const WARM = [0x8c3b3b, 0x2f5d8c, 0x3f7a55, 0xb07a2e, 0x6a4c8c, 0x3c7f88];
    // furniture of one room, in the form of furnishRoom (js/campus.js); p from the west wall, v from the corridor wall towards the window
    function furnish(id) {
        const r = rooms[id], w = r.x1 - r.x0, L = r.z1 - r.z0, out = [];
        const put = (m, p, v, y, sp, sv, h, hard, tint) => out.push({ m: tint === undefined ? m : 'tint', x: r.x0 + p, z: r.side === 'S' ? r.z0 + v : r.z1 - v, y: y + h / 2, w: sp, h, d: sv, solid: hard, tint });
        const both = fn => [0, 1].forEach(s => fn(p => (s ? w - p : p), s));       // the same along the west and the east wall
        const table = (p, v, sp, sv, m = 'wood') => { put(m, p, v, 0.7, sp, sv, 0.04, true); put('metal', p, v, 0, sp * 0.85, sv * 0.85, 0.7); };
        const chair = (p, v, dp, dv, m = 'seat') => { put(m, p, v, 0.43, 0.42, 0.42, 0.05); put(m, p + dp * 0.19, v + dv * 0.19, 0.48, dp ? 0.05 : 0.42, dv ? 0.05 : 0.42, 0.42); put('metal', p, v, 0, 0.34, 0.34, 0.43); };
        const screen = (p, v, sp, sv) => put('dark', p, v, 0.78, sp, sv, 0.34);
        const bed = (p, v, head, tint) => {                      // head = -1: the pillow is at the corridor end
            put('wood', p, v, 0.12, 0.88, 1.9, 0.24, true); put('white', p, v, 0.36, 0.84, 1.84, 0.12);
            put('', p, v - head * 0.25, 0.42, 0.86, 1.36, 0.09, false, tint); put('white', p, v + head * 0.68, 0.48, 0.55, 0.36, 0.1);
            put('darkWood', p, v + head * 0.94, 0, 0.88, 0.04, 0.85);
        };
        const shelves = (at, v0, v1, fill) => {
            put('metal', at(0.3), (v0 + v1) / 2, 0, 0.5, v1 - v0, 0.06, true);
            for (let s = 0; s < 4; s++) put('metal', at(0.3), (v0 + v1) / 2, 0.45 * s + 0.45, 0.5, v1 - v0, 0.04);
            [v0, v1].forEach(v => put('metal', at(0.3), v, 0, 0.5, 0.05, 1.9));
            for (let s = 0; s < 4; s++) for (let v = v0 + 0.35; v < v1 - 0.2; v += 0.6) put('', at(0.3), v, 0.49 + 0.45 * (s - 1) + (s ? 0 : 0.02), 0.4, 0.45, 0.24, false, fill(s, v));
        };
        const low = (p, v, sv) => {                              // a tea place: korpe around a low table
            const t = WARM[(r.a + Math.round(p)) % 6], b = 0.5;
            [[p - 0.62, v, b, sv], [p + 0.62, v, b, sv]].forEach(([a, c, x, y]) => put('', a, c, 0, x, y, 0.08, false, t));
            [-1, 1].forEach(s => put('', p, v + s * (sv / 2 - b / 2), 0, 0.74, b, 0.08, false, WARM[(r.a + 3) % 6]));
            put('darkWood', p, v, 0.27, 0.72, sv - 1.1, 0.05, true); put('darkWood', p, v, 0, 0.5, sv - 1.4, 0.27);
            for (let c = -1; c <= 1; c++) both((_, s) => put('white', p + (s ? 0.22 : -0.22), v + c * (sv - 1.6) / 2.4, 0.32, 0.09, 0.09, 0.05));
            put('metal', p, v, 0.32, 0.18, 0.18, 0.18);
        };
        const desks = pc => {                                    // places in two columns, looking at the board on the corridor wall
            for (let v = 2.2; v < L - 1; v += 1.3) both(at => { table(at(0.75), v, 1.1, 0.5); chair(at(0.75), v + 0.5, 0, 1); if (pc) screen(at(0.75), v - 0.08, 0.5, 0.04); });
        };
        switch (r.kind) {
        case 'bed': case 'staff': both((at, s) => {              // along a wall: nightstand, bed, two narrow wardrobes, bed, nightstand
            const tint = WARM[(r.a + r.f + s) % 6];
            if (r.kind === 'staff' && s) { table(at(0.45), 3.1, 0.7, 1.5, 'darkWood'); chair(at(1.05), 3.1, -1, 0); put('darkWood', at(0.3), 4.9, 0, 0.5, 1.4, 1.9, true); return; }
            [0.28, 5.92].forEach(v => { put('wood', at(0.28), v, 0, 0.45, 0.45, 0.5, true); put('darkWood', at(0.5), v, 0.28, 0.02, 0.35, 0.02); });
            bed(at(0.48), 1.5, -1, tint); bed(at(0.48), 4.7, 1, tint);
            [2.8, 3.4].forEach(v => { put('wood', at(0.33), v, 0, 0.55, 0.58, 2, true); put('darkWood', at(0.62), v + 0.2, 0.95, 0.03, 0.03, 0.2); });
        }); break;
        case 'cook':                                             // only what is needed to cook
            put('white', 0.33, 3.7, 0, 0.6, 4.6, 0.86, true); put('darkWood', 0.33, 3.7, 0.86, 0.64, 4.6, 0.04);
            put('white', 0.22, 3.7, 1.5, 0.36, 4.6, 0.6);
            [2.2, 4].forEach(v => { put('dark', 0.35, v, 0, 0.62, 0.6, 0.905); [-0.14, 0.14].forEach(a => [-0.14, 0.14].forEach(b => put('metal', 0.33 + a, v + b, 0.905, 0.16, 0.16, 0.02))); });
            put('metal', 0.35, 5.3, 0.88, 0.45, 0.6, 0.035); put('metal', 0.12, 5.3, 0.9, 0.04, 0.04, 0.28);
            put('white', 0.38, 0.6, 0, 0.65, 0.65, 1.85, true); put('metal', 0.72, 0.4, 0.8, 0.03, 0.03, 0.6);
            put('metal', w - 0.33, 4, 0, 0.6, 1.8, 0.88, true); put('white', w - 0.33, 3.6, 0.88, 0.4, 0.5, 0.3);
            break;
        case 'tea':
            if (w > 4) [1.35, w - 1.35].forEach(p => [1.9, 4.6].forEach(v => low(p, v, 2.3))); else low(w / 2, 4.2, 2.8);
            break;
        case 'wc': for (let v = 0.6; v < L - 0.4; v += 1) {
            if (Math.abs(v - L / 2) > 1.2 || w > 3.3) { put('white', r.a === 24 ? w - 0.4 : 0.4, v, 0, 0.6, 0.38, 0.42, true); put('locker', r.a === 24 ? w - 0.7 : 0.7, v + 0.5, 0.1, 1.4, 0.04, 1.8, true); }
        } break;
        case 'shower': for (let v = 0.65; v < L - 0.4; v += 1.1) {
            const at = p => (r.a === 46 ? w - p : p);
            put('white', at(0.55), v, 0, 1, 1, 0.08); put('locker', at(0.6), v + 0.55, 0, 1.1, 0.04, 1.9, true); put('metal', at(0.08), v, 0.9, 0.04, 0.04, 1.15); put('metal', at(0.2), v, 2, 0.24, 0.16, 0.04);
        } break;
        case 'wash': both(at => { for (let v = 0.9; v < L - 0.4; v += 0.85) { if (Math.abs(v - L / 2) < 0.95) continue; put('white', at(0.28), v, 0.72, 0.45, 0.55, 0.16, true); put('metal', at(0.12), v, 0.88, 0.04, 0.04, 0.2); put('metal', at(0.03), v, 1.25, 0.02, 0.5, 0.7); } }); break;
        case 'laundry': both(at => [0.9, 1.6, 4.6, 5.3].forEach(v => { put('white', at(0.35), v, 0, 0.6, 0.62, 0.86, true); put('dark', at(0.66), v, 0.25, 0.02, 0.36, 0.36); })); break;
        case 'med':
            put('metal', 0.5, 4.9, 0, 0.6, 1.7, 0.5, true); put('white', 0.5, 4.9, 0.5, 0.7, 1.9, 0.12); put('white', 0.5, 5.6, 0.62, 0.45, 0.35, 0.08);
            table(w - 0.5, 4.4, 0.7, 1.4, 'white'); chair(w - 1.1, 4.4, -1, 0); put('white', w - 0.25, 2, 0, 0.4, 1.6, 1.8, true);
            break;
        case 'store': both(at => shelves(at, 0.4, 5.9, (s, v) => [0xb58a55, 0x8f9aa3, 0xc9a46a][(s + Math.round(v * 2)) % 3])); break;
        case 'linen': both(at => shelves(at, 0.4, 5.9, (s, v) => [0xffffff, 0xe8eef5, 0xf3ece0][(s + Math.round(v * 2)) % 3])); break;
        case 'camera':
            table(0.45, 3.4, 0.7, 3.2, 'darkWood'); [2.4, 3.4, 4.4].forEach(v => { screen(0.35, v, 0.04, 0.6); chair(1.15, v, 1, 0); });
            [2.2, 3.4, 4.6].forEach(v => put('dark', 0.04, v, 1.35, 0.05, 1, 0.6));
            put('metal', w - 0.35, 5.2, 0, 0.6, 0.7, 1.7, true);
            break;
        case 'media': desks(true); put('dark', w / 2, L - 0.4, 0, 0.5, 0.4, 1.1, true); break;
        case 'olymp': desks(false); put('board', 0.04, 2.2, 0.9, 0.04, 2, 1.1); break;
        case 'boss':
            table(w / 2, 4.7, 1.6, 0.75, 'darkWood'); chair(w / 2, 5.4, 0, 1, 'dark'); [-0.4, 0.4].forEach(a => chair(w / 2 + a, 3.9, 0, -1)); screen(w / 2 + 0.4, 4.75, 0.5, 0.04);
            put('darkWood', w - 0.25, 2.2, 0, 0.4, 1.6, 1.9, true); put('sofa', 0.45, 2.3, 0, 0.8, 1.7, 0.42, true); put('sofa', 0.12, 2.3, 0.42, 0.2, 1.7, 0.4);
            break;
        case 'fitness':
            for (let p = 1.1; p < w - 0.6; p += 1.5) { put('dark', p, 5, 0, 0.75, 1.7, 0.16, true); [-0.34, 0.34].forEach(a => put('metal', p + a, 5.7, 0.16, 0.05, 0.05, 1.1)); put('dark', p, 5.7, 1.2, 0.72, 0.1, 0.22); }
            [2, 6].forEach(p => {                                 // benches with a barbell
                put('red', p, 2.3, 0.35, 0.32, 1.3, 0.1, true); put('metal', p, 2.3, 0, 0.12, 1, 0.35);
                [-0.5, 0.5].forEach(a => put('metal', p + a, 1.75, 0, 0.06, 0.06, 1)); put('metal', p, 1.75, 1, 1.7, 0.04, 0.04); [-0.75, 0.75].forEach(a => put('dark', p + a, 1.75, 0.83, 0.1, 0.38, 0.38));
            });
            put('metal', 0.3, 3.2, 0.3, 0.4, 1.6, 0.06, true); put('metal', 0.3, 3.2, 0.75, 0.4, 1.6, 0.06); for (let v = 2.6; v < 4; v += 0.3) [0.36, 0.81].forEach(y => put('dark', 0.3, v, y, 0.32, 0.14, 0.14));
            put('mat', w - 0.8, 2.6, 0, 1.2, 2.2, 0.05);
            break;
        case 'hall':
            [0.35, w - 0.35].forEach(p => { put('sofa', p, 3.6, 0, 0.6, 1.8, 0.42, true); put('sofa', p + (p < 1 ? -0.22 : 0.22), 3.6, 0.42, 0.14, 1.8, 0.4); });
            [0.35, w - 0.35].forEach(p => { put('white', p, 5.7, 0, 0.36, 0.36, 0.4, true); put('green', p, 5.7, 0.4, 0.55, 0.55, 0.7); });
            break;
        }
        return out;
    }

    FLOORS.forEach(f => { ((window.BIL_FLOORS = window.BIL_FLOORS || {})[f] = window.BIL_FLOORS[f] || {}).dormitory = plan(f); });
    window.BIL_ROOM_NAMES = Object.assign(window.BIL_ROOM_NAMES || {}, names);
    const wells = layout(2).filter(r => r.kind === 'stair').map(r => [r.x0, r.z0, r.x1, r.z1, 'z', 1]);     // form of STAIRS in js/campus.js
    return { floors: FLOORS.length, wells, windows, stairs: STAIR_X, door: DOOR, furnish };
})();
