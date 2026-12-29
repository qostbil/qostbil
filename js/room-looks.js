// Looks of rooms made by hand from the school's photos, in the form js/walk-look.js draws.
// Floor tiles, ceiling and lamps are the same in the whole school (buildFloor in js/campus.js) unless a photo shows another floor.
// type 'sign' is a picture from js/room-art.js, 'glass' a see-through box; the AI's looks may have neither.
// x, z are metres from the room's north-west corner, y from its floor. A look published by the staff replaces these.
window.BIL_ROOM_LOOKS = (() => {
    const box = (x, y, z, w, h, d, color) => ({ type: 'box', x, y, z, w, h, d, color });
    const row = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).flat();

    // 407, computer room (photo of Dec 28): blue end wall, computers along three walls, striped blinds on three windows
    function computers() {
        const L = 5.7, D = 8.8, H = 2.95, WOOD = '#cf9a68', DARK = '#33363c', PLY = '#d8b27c', BOARD = '#bd8a5e';
        // a computer desk; the person looks towards turn: 0 = south, 90 = east, 270 = west
        const place = (x, z, turn, len) => {
            const at = (across, fwd) => ({ 0: [x + across, z + fwd], 90: [x + fwd, z - across], 270: [x - fwd, z + across] }[turn]);
            const put = (across, fwd, y, w, h, d, color) => { const [px, pz] = at(across, fwd); return turn ? box(px, y, pz, d, h, w, color) : box(px, y, pz, w, h, d, color); };
            const [cx, cz] = at(0, -0.6);
            return [
                { type: 'table', x, z, y: 0, w: turn ? 0.6 : len, d: turn ? len : 0.6, h: 0.75, turn: 0, color: WOOD },
                put(0, 0.2, 0.3, len - 0.1, 0.4, 0.02, BOARD),
                put(0, 0.1, 0.84, 0.54, 0.32, 0.03, DARK), put(0, 0.12, 0.75, 0.2, 0.1, 0.12, DARK), put(0, -0.12, 0.75, 0.42, 0.02, 0.14, DARK),
                { type: 'chair', x: cx, z: cz, y: 0, w: 0.4, d: 0.4, h: 0.85, turn, color: PLY }
            ];
        };
        const books = ['#2b4c7e', '#8b2f2f', '#e4ddcf', '#2f6b4f', '#3a3a40', '#b98a2e'];
        const items = [
            box(L / 2 + 0.05, 0, D - 0.02, 5.6, H, 0.02, '#9cc4d4'),
            ...row(5, i => place(0.95 + i * 0.8, 8.42, 0, 0.78)),
            ...row(5, i => place(0.42, 7.6 - i * 0.95, 270, 0.93)),
            ...row(4, i => place(5.36, 7.95 - i * 0.9, 90, 0.88)),
            // bookcase in the corner by the blue wall
            box(5.24, 0, D - 0.05, 0.86, 2.05, 0.02, BOARD), box(4.8, 0, 8.63, 0.03, 2.05, 0.3, WOOD), 
            ...row(5, i => box(5.22, 0.05 + i * 0.49, 8.63, 0.84, 0.03, 0.3, WOOD)),
            ...row(3, s => row(5, i => box(4.9 + i * 0.13, 0.08 + s * 0.49, 8.6, 0.1, 0.26 + (i * 7 + s) % 3 * 0.04, 0.2, books[(i + s * 2) % 6]))),
            // desk with the tea tray by the door, white table by the windows
            { type: 'table', x: 5.36, z: 2.3, y: 0, w: 0.6, d: 1.2, h: 0.75, turn: 0, color: WOOD },
            box(5.36, 0.75, 2.3, 0.35, 0.02, 0.5, '#a3202a'), box(5.3, 0.77, 2.2, 0.08, 0.1, 0.08, '#f4f1ea'), box(5.42, 0.77, 2.4, 0.08, 0.1, 0.08, '#f4f1ea'),
            { type: 'table', x: 1.45, z: 1.7, y: 0, w: 0.7, d: 1.4, h: 0.76, turn: 0, color: '#f3f3f1' },
            ...row(2, i => [
                { type: 'chair', x: 0.8, z: 1.35 + i * 0.7, y: 0, w: 0.4, d: 0.4, h: 0.85, turn: 90, color: PLY },
                { type: 'chair', x: 2.1, z: 1.35 + i * 0.7, y: 0, w: 0.4, d: 0.4, h: 0.85, turn: 270, color: PLY }]),
            // light floor boards
            ...row(14, i => box(0.3 + i * 0.4, 0, D / 2, 0.2, 0.016, 8.6, i % 3 ? '#cfc8bb' : '#c9c1b3')),
            // blinds: dark stripes with gaps, so the yard still shows between them
            ...[1.65, 4.2, 7.0].flatMap(z => [box(0.14, H - 0.12, z, 0.08, 0.08, 2.2, '#565a64'), ...row(13, i => box(0.13, 0.86 + i * 0.155, z, 0.012, 0.075, 2.2, '#565a64'))])
        ];
        return { wall: '#e8e6e3', floor: '#d3ccbf', keep_furniture: false, items };
    }

    // hall of the 4th floor (photo of Dec 28): white walls, yellow piers and a yellow portal to the stairs, grey boards
    function hall4() {
        const H = 2.95, YELLOW = '#efb83c', WHITE = '#eceae7', DARK = '#3b3d42', GREY = '#85888b', WOOD = '#b5701f', METAL = '#23252a';
        const Z = 19.2, X = 5.82;                                    // from the building's middle to the corner of the hall
        const END = Z + 8.72, WEST = 0.1;
        const windows = [-5.3, -1.8, 1.4, 4.3, 7.4].map(z => z + Z);
        const wall = (x0, x1, y, h, color) => box((x0 + x1) / 2 + X, y, END, x1 - x0, h, 0.16, color);
        const zebra = z => [box(0.2, 2.74, z, 0.09, 0.1, 2.05, DARK), ...row(6, i => box(0.19, 1.86 + i * 0.15, z, 0.012, 0.085, 2.0, DARK))];
        const radiator = z => row(9, i => box(0.17, 0.15, z - 0.48 + i * 0.12, 0.09, 0.58, 0.09, '#f6f6f4'));
        const items = [
            // piers between the windows
            ...[[-9.0, -6.3], [-4.3, -2.8], [-0.8, 0.4], [2.4, 3.3], [5.3, 6.4]].map(([a, b]) => box(WEST + 0.01, 0, (a + b) / 2 + Z, 0.03, H, b - a, YELLOW)),
            ...windows.flatMap(z => [...zebra(z), ...radiator(z)]),
            // end wall: portal to the stairs, white wall up to the door
            wall(-5.73, -5.3, 0, H, YELLOW), wall(-3.0, -2.35, 0, H, YELLOW), wall(-5.3, -3.0, 2.58, H - 2.58, YELLOW), wall(-2.35, -1.93, 0, H, WHITE),
            box(X - 4.2, 2.66, END - 0.1, 0.34, 0.13, 0.03, '#1f9d6b'),
            // half of an arched wooden door, standing open against the portal
            ...row(15, i => box(X - 3.03 - i * 0.04, 0.02, END - 0.02, 0.04, 2.02 - 0.4 * (i / 14) ** 2.6, 0.05, WOOD)),
            ...row(3, i => box(X - 3.3, 0.2 + i * 0.56, END - 0.055, 0.36, 0.42, 0.02, '#c98434')),
            box(X - 3.56, 0.98, END - 0.08, 0.04, 0.14, 0.05, METAL),
            // bin, black metal bench, grey desk with a screen
            box(X - 2.1, 0, END - 0.3, 0.26, 0.32, 0.26, '#1f5b45'),
            box(0.75, 0.42, Z + 5.85, 0.5, 0.05, 1.3, METAL), box(0.5, 0.86, Z + 5.85, 0.04, 0.04, 1.3, METAL),
            ...row(9, i => box(0.5, 0.45, Z + 5.29 + i * 0.14, 0.025, 0.42, 0.025, METAL)),
            ...row(2, i => [box(0.55, 0, Z + 5.25 + i * 1.2, 0.04, 0.42, 0.04, METAL), box(0.96, 0, Z + 5.25 + i * 1.2, 0.04, 0.64, 0.04, METAL), box(0.75, 0.62, Z + 5.25 + i * 1.2, 0.46, 0.04, 0.05, METAL)]),
            box(1.0, 0.73, Z + 3.0, 1.4, 0.03, 0.7, GREY), box(0.32, 0, Z + 3.0, 0.03, 0.73, 0.68, GREY), box(1.68, 0, Z + 3.0, 0.03, 0.73, 0.68, GREY),
            box(1.0, 0.3, Z + 3.3, 1.34, 0.85, 0.02, GREY),
            // boards of the floor
            box(2.85, 0, Z - 0.2, 5.7, 0.012, 17.9, '#bfbab4'),
            ...row(14, i => box(0.3 + i * 0.4, 0, Z - 0.2, 0.2, 0.016, 17.8, i % 3 ? '#b9b3ac' : '#c6c1bb'))
        ];
        return { wall: WHITE, floor: '#bfbab4', keep_furniture: false, items };
    }

    // ---- block 1 and the addition, from the photos of Dec 29. Here x, z are metres from the building's middle, as on the plans ----
    const YELLOW = '#e9b23c', PVC = '#f3f3f1', OAK = '#ab825a', ASH = '#b7a792', STEEL = '#b9bdc1', BLACK = '#26272b', PURPLE = '#bfa3da';
    const from = (x0, z0, look) => ({ keep_furniture: true, ...look, items: look.items.map(it => ({ ...it, x: it.x - x0, z: it.z - z0 })) });
    const sign = (art, x, y, z, w, h, turn, more) => ({ type: 'sign', art, x, y, z, w, h, d: 0.02, turn, color: '#ffffff', ...more });
    const glass = (x, y, z, w, h, d) => ({ type: 'glass', x, y, z, w, h, d, color: '#cfe3ec' });
    const radiator = (x, z, along) => row(8, i => (along ? box(x - 0.42 + i * 0.12, 0.15, z, 0.09, 0.55, 0.09, '#f6f6f4') : box(x, 0.15, z - 0.42 + i * 0.12, 0.09, 0.55, 0.09, '#f6f6f4')));
    const plant = (x, z, h = 1.5) => [box(x, 0, z, 0.36, 0.32, 0.36, '#a65a3c'), box(x, 0.32, z, 0.07, h * 0.45, 0.07, '#4a3524'),
        ...row(9, i => box(x + Math.cos(i * 2.4) * 0.22, h * (0.42 + i * 0.05), z + Math.sin(i * 2.4) * 0.22, 0.34, 0.1, 0.34, i % 2 ? '#2f6b3a' : '#3f8248'))];
    // white plastic partition along x (or z): blind lower part, glass above, posts at the given places
    const partition = (posts, line, H, along) => {
        const b = (u, y, w, h, t, color) => (along ? box(u, y, line, w, h, t, color) : box(line, y, u, t, h, w, color));
        return row(posts.length - 1, i => {
            const a = posts[i], c = posts[i + 1], m = (a + c) / 2, w = c - a - 0.06;
            return [b(m, 0, w, 0.95, 0.05, PVC), b(m, 0.95, w, 0.07, 0.08, '#ffffff'), b(m, 2.15, w, 0.07, 0.08, '#ffffff'),
                along ? glass(m, 1.02, line, w, 1.13, 0.02) : glass(line, 1.02, m, 0.02, 1.13, w), along ? glass(m, 2.22, line, w, H - 2.3, 0.02) : glass(line, 2.22, m, 0.02, H - 2.3, w)];
        }).concat(posts.map(u => b(u, 0, 0.08, H, 0.09, '#ffffff')));
    };
    // panel of ash slats with mirrors between them, facing east (dir 1) or west (dir -1)
    const slats = (x, z, w, H) => [box(x, 0.05, z, 0.05, H - 0.2, w, '#93a3a8'), ...row(8, i => box(x, 0.1 + i * (H - 0.25) / 8, z, 0.08, 0.2, w, ASH))];

    // entrance hall, corridor with the stepped seats, room behind plastic walls
    function hall1() {
        const H = 3.05, W = 12.79, E = 23.96;
        const beam = (x, z, w, d) => box(x, H - 0.42, z, w, 0.41, d, YELLOW);
        const cushion = (x, y, z, i) => box(x, y, z, 0.4, 0.05, 0.4, ['#2f4a63', '#7c2f38', '#8b7f6a'][i % 3]);
        return from(3.07, -8.95, { wall: '#ebe8e2', items: [
            // yellow beams and piers
            beam(17.62, -1.25, 0.4, 15.2), beam(12.6, -6.05, 0.45, 5.6), beam(5.95, -6.05, 0.4, 5.6), beam(W + 0.1, 2.4, 0.22, 8.3),
            box(17.62, 0, -5.88, 0.42, H, 0.36, YELLOW), box(17.62, 0, -0.9, 0.42, H, 0.42, YELLOW), box(17.62, 0, 2.62, 0.42, H, 0.42, YELLOW),
            box(12.6, 0, -8.72, 0.45, H, 0.26, YELLOW), box(12.6, 0, -3.34, 0.45, H, 0.22, YELLOW), box(W + 0.08, 0, 4.0, 0.18, H, 0.45, YELLOW), box(W + 0.08, 0, -2.4, 0.18, H, 0.7, YELLOW),
            box(E, 0, -3.95, 0.05, H, 0.24, YELLOW), box(E, 2.12, -4.95, 0.05, H - 2.12, 1.9, YELLOW), box(23.4, 0, -6.0, 1.1, H, 0.05, YELLOW),
            // oval mirror on the middle pier
            box(17.62, 1.05, -0.67, 0.34, 0.85, 0.03, '#dfe3e6'), box(17.62, 1.1, -0.65, 0.27, 0.75, 0.03, '#8fa3ad'),
            // state symbols: white frame, ash panels, emblem, flag, blue board
            box(W + 0.04, 0, 1.0, 0.05, 2.62, 5.4, ASH), sign('ash', W + 0.075, 0.1, 1.0, 3.1, 2.4, 90), slats(W + 0.05, 3.12, 0.95, 2.6), slats(W + 0.05, -1.15, 0.95, 2.6),
            ...[3.68, 2.58, -0.6, -1.7].map(z => box(W + 0.08, 0, z, 0.14, 2.62, 0.13, '#ffffff')), box(W + 0.08, 2.5, 1.0, 0.14, 0.13, 5.5, '#ffffff'),
            sign('emblem', W + 0.1, 1.62, 0.95, 0.62, 0.62, 90), sign('anthem', W + 0.1, 0.55, -0.05, 0.72, 1.7, 90),
            box(13.15, 0, 1.95, 0.36, 0.05, 0.36, '#b8923a'), box(13.15, 0.05, 1.95, 0.035, 2.3, 0.035, '#c9a23c'), box(13.15, 2.35, 1.95, 0.05, 0.16, 0.14, '#c9a23c'),
            sign('flag', 13.18, 0.28, 1.9, 0.5, 1.95, 90, { back: true }), sign('flag', 13.15, 0.28, 1.9, 0.5, 1.95, 45, { back: true }),
            plant(13.2, -2.45), plant(13.2, 6.1, 1.7),
            // turnstile between two steel railings
            box(15.6, 0, 5.4, 0.5, 0.04, 0.42, BLACK), box(15.6, 0.04, 5.4, 0.14, 0.78, 0.2, BLACK), box(15.46, 0.8, 5.4, 0.2, 0.2, 0.36, BLACK), box(15.74, 0.8, 5.4, 0.2, 0.2, 0.36, BLACK),
            ...[-1, 1].map(k => box(15.6 + k * 0.32, 0.72, 5.4, 0.42, 0.035, 0.035, STEEL)),
            ...[[12.95, 14.45], [16.75, 17.45]].flatMap(([a, b]) => [box((a + b) / 2, 0.92, 5.75, b - a, 0.05, 0.05, STEEL), box((a + b) / 2, 0.5, 5.75, b - a, 0.035, 0.035, STEEL), ...[a + 0.03, b - 0.03].map(x => box(x, 0, 5.75, 0.06, 0.95, 0.06, STEEL))]),
            ...[14.45, 16.75].flatMap(x => [box(x, 0.92, 5.3, 0.05, 0.05, 0.9, STEEL), box(x, 0.5, 5.3, 0.035, 0.035, 0.9, STEEL), box(x, 0, 4.88, 0.06, 0.95, 0.06, STEEL)]),
            // room behind plastic walls, its door stands open
            partition([17.9, 19.2, 20.5, 21.8], 2.78, H, true), partition([22.75, 23.94], 2.78, H, true), box(22.28, 2.15, 2.78, 0.9, 0.07, 0.08, '#ffffff'), glass(22.28, 2.22, 2.78, 0.9, 0.75, 0.02),
            box(22.72, 0, 3.24, 0.05, 0.95, 0.85, PVC), glass(22.72, 0.95, 3.24, 0.03, 1.15, 0.8),
            partition([2.85, 3.75, 4.95, 6.5], 17.62, H, false), sign('amanat', 17.56, 0.95, 4.75, 1.25, 1.75, 270),
            // trophy case and information kiosk
            box(20.65, 0, -5.86, 4.4, 2.6, 0.3, '#ffffff'), sign('trophies', 20.65, 0.18, -5.695, 3.96, 2.22, 0),
            box(18.12, 0, -5.45, 0.62, 0.04, 0.4, BLACK), box(18.12, 0.04, -5.45, 0.56, 1.8, 0.07, BLACK), sign('kiosk', 18.12, 0.08, -5.405, 0.52, 1.72, 0),
            // wall with the television, sofa on a carpet
            box(E - 0.04, 0, -1.25, 0.06, 2.62, 4.7, '#ffffff'), sign('ash', E - 0.08, 0.1, -1.25, 2.9, 2.4, 270), slats(E - 0.06, -3.1, 0.75, 2.5), slats(E - 0.06, 0.6, 0.75, 2.5),
            ...[-2.65, 0.15].map(z => box(E - 0.12, 0, z, 0.14, 2.15, 0.13, '#ffffff')), box(E - 0.12, 2.05, -1.25, 0.14, 0.13, 2.9, '#ffffff'),
            box(E - 0.12, 1.25, -1.25, 0.05, 0.72, 1.25, BLACK), sign('tv', E - 0.15, 1.28, -1.25, 1.2, 0.66, 270), sign('motto', E - 0.09, 0.98, -1.25, 0.95, 0.22, 270),
            box(22.35, 0, -1.25, 2.6, 0.012, 4.9, '#96404f'),
            box(22.55, 0.08, -1.25, 0.95, 0.35, 3.9, '#4d7d9b'), box(22.92, 0.43, -1.25, 0.24, 0.42, 3.7, '#466f8a'), ...[-3.15, 0.65].map(z => box(22.55, 0.08, z, 0.95, 0.6, 0.22, '#466f8a')), ...[-2.0, -0.5].map(z => box(22.45, 0.43, z, 0.6, 0.012, 0.02, '#2b5068')),
            // stepped seats of dark wood under the windows, wall of false wood that hides the wash place
            ...row(3, i => box(9.3, i * 0.32, -8.72 + (2 - i) * 0.32 + 0.35, 5.9, 0.32, 0.75 + (2 - i) * 0.64, i % 2 ? '#9c744d' : OAK)),
            ...row(2, i => box(6.05 + (1 - i) * 0.25, i * 0.32, -5.85, 0.5 + (1 - i) * 0.5, 0.32, 1.7, i % 2 ? '#9c744d' : OAK)),
            ...row(10, i => cushion(6.9 + i * 0.55, i % 2 ? 0.96 : 0.64, i % 2 ? -8.4 : -7.68, i)), ...row(3, i => cushion(5.98, 0.64, -6.45 + i * 0.55, i)),
            box(5.72, 0, -6.95, 0.08, H, 3.9, OAK), sign('oak', 5.77, 0, -6.95, 3.9, H, 90), ...row(15, i => box(5.62, 0, -8.75 + i * 0.26, 0.07, H, 0.06, BLACK)),
            sign('ornament', 5.79, 1.5, -6.7, 0.5, 1.2, 90),
            // blinds
            ...[4.6, 8.05, 11.0, 14.2, 16.6].flatMap(x => row(5, i => box(x, 2.2 + i * 0.13, -8.78, 1.7, 0.085, 0.03, '#7f93ad'))),
            // shelves for school bags
            box(9.95, 0, -3.38, 4.4, 2.0, 0.03, '#c9b79f'), ...row(6, i => box(9.95, Math.min(1.97, i * 0.4), -3.57, 4.4, 0.03, 0.38, '#c9b79f')), ...row(11, i => box(7.76 + i * 0.438, 0, -3.57, 0.03, 2.0, 0.38, '#c9b79f')),
            ...row(5, i => box(8.4 + i * 0.876, 0.43 + (i % 3) * 0.4, -3.58, 0.3, 0.3, 0.26, ['#2a2c33', '#2f4a7a', '#26282d', '#5a2f3a', '#33363c'][i])),
            // yellow and grey sofa
            box(14.0, 0, -8.05, 0.9, 0.42, 1.2, '#e6de55'), box(15.3, 0, -8.05, 1.7, 0.42, 1.2, '#9a9da0'), box(14.0, 0.42, -8.45, 0.9, 0.4, 0.35, '#e6de55'), box(15.3, 0.42, -8.45, 1.7, 0.4, 0.35, '#9a9da0'),
            // sign of the teachers' canteen
            radiator(13.4, -8.8, true)
        ].flat(2) });
    }

    // the guard's room beside the main door
    const entrance = () => from(13.58, 6.55, { wall: '#ebe8e2', keep_furniture: false, items: [
        partition([6.85, 7.6, 8.75], 14.3, 3.05, false), box(13.72, 1.4, 7.4, 0.05, 0.45, 0.35, '#b9bdc1'), box(13.85, 0.7, 8.2, 0.5, 0.04, 0.8, '#b5834c'), box(13.8, 0.74, 8.2, 0.05, 0.35, 0.5, BLACK),
        box(16.35, 2.35, 6.86, 0.75, 0.28, 0.2, '#a3182c')
    ].flat(2) });

    // wash place: tiles and two basins beside the door of the teachers' canteen
    const washing = () => from(0.57, -8.95, { wall: '#ebe8e2', keep_furniture: false, items: [
        sign('tiles', 0.4, 0, -6.75, 4.0, 2.0, 90), sign('canteen', 0.42, 1.15, -5.05, 0.4, 0.3, 90),
        ...[-5.7, -6.7, -7.7].flatMap(z => [box(0.55, 0, z, 0.16, 0.7, 0.16, '#fbfbfa'), box(0.62, 0.7, z, 0.42, 0.14, 0.52, '#fbfbfa'), box(0.62, 0.845, z, 0.3, 0.01, 0.38, '#d5dadd'), box(0.46, 0.84, z, 0.05, 0.14, 0.05, STEEL), box(0.44, 1.3, z + 0.3, 0.09, 0.22, 0.11, '#ffffff')]),
        box(1.2, 0, -8.4, 0.36, 0.5, 0.36, '#1f5b45')
    ] });

    // passage to block 2: violet wall with the programme and the wall of fame, sayings under the ceiling, map of the world
    function passage() {
        const H = 2.45, N = -2.84, S = -0.86;
        const panes = (a, b) => row(Math.round((b - a) / 0.85), i => { const w = (b - a) / Math.round((b - a) / 0.85), x = a + (i + 0.5) * w; return [box(x, 0, S, w, 0.9, 0.04, PVC), box(x, 0.9, S, w, H - 0.9, 0.03, '#ffffff'), box(x, 1.0, S - 0.02, w - 0.1, 0.72, 0.02, '#c9dbe3'), box(x, 1.8, S - 0.02, w - 0.1, 0.55, 0.02, '#c9dbe3')]; });
        return from(-7.0, -2.8, { wall: '#ebe8e2', items: [
            box(-1.35, 0, N, 11.3, H, 0.08, PURPLE), box(6.15, 0, N, 1.7, H, 0.08, PURPLE), box(4.8, 2.12, N, 1.0, H - 2.12, 0.08, PURPLE),
            sign('ornament', -4.75, 0.7, N + 0.06, 0.32, 1.6, 0), sign('program', -2.4, 0.68, N + 0.055, 4.3, 1.75, 0), sign('ornament', -0.05, 0.7, N + 0.06, 0.32, 1.6, 0), sign('fame', 2.2, 0.68, N + 0.055, 3.95, 1.72, 0),
            ...[-3.6, -1.0, 2.2].flatMap(x => radiator(x, N + 0.12, true)), box(-1.35, 0.08, N + 0.08, 11.2, 0.05, 0.05, '#f6f6f4'),
            // the map with light behind it
            box(-5.45, 0, S, 2.9, H, 0.05, OAK), sign('map', -5.45, 0.32, S - 0.05, 2.86, 2.08, 180), box(-5.45, 0, S - 0.17, 2.9, 0.3, 0.3, '#9c744d'), box(-3.96, 0, S - 0.15, 0.08, H, 0.34, OAK), box(-6.94, 0, S - 0.15, 0.08, H, 0.34, OAK),
            panes(-3.9, 0.6), panes(1.6, 6.95),
            // sayings, read on the way in
            ...['q1', 'q2', 'q3', 'q4', 'q5', 'q6'].map((q, i) => sign(q, -5.3 + i * 1.95, 2.1, -1.85, 1.7, 0.33, 270)),
            ...[-6.96, 6.96].flatMap(x => [box(x, 2.12, -1.85, 0.05, H - 2.12, 1.9, YELLOW)])
        ].flat(2) });
    }

    // 2nd floor hall: instruments on the wall, violet curtains, folded tennis tables and wardrobes
    function hall2() {
        const tennis = x => [box(x, 0.12, -3.62, 1.5, 1.5, 0.04, '#4f74cf'), box(x, 0.1, -3.62, 1.56, 0.04, 0.07, '#cfd3d8'), box(x, 1.6, -3.62, 1.56, 0.04, 0.07, '#cfd3d8'), ...[-0.45, 0.45].map(a => box(x + a, 0, -3.72, 0.05, 1.1, 0.12, '#cfd3d8')), box(x, 0.85, -3.72, 0.9, 0.05, 0.05, '#cfd3d8')];
        return from(5.57, -8.95, { items: [
            sign('instruments', 12.3, 0.95, -7.0, 2.9, 1.15, 90),
            sign('purple', 15.35, 0.1, -8.72, 4.5, 3.15, 0), box(15.35, 3.22, -8.75, 4.6, 0.05, 0.08, '#e9e9ea'),
            box(17.9, 1.3, -8.8, 0.45, 0.32, 0.03, '#f2f2ee'),
            ...row(3, i => [box(17.4 + i * 1.02, 0, -3.62, 1.0, 2.1, 0.5, '#e7dcc0'), box(17.4 + i * 1.02, 0.05, -3.88, 0.012, 2.0, 0.012, '#a99b7c'), box(17.46 + i * 1.02, 1.0, -3.88, 0.02, 0.12, 0.03, STEEL)]).flat(),
            ...tennis(20.9), box(22.1, 0, -3.65, 0.3, 0.35, 0.3, BLACK)
        ].flat(2) });
    }

    // gym: painted floor, orange lower walls, white ribs on the ceiling, wall bars, net
    function gym() {
        const W = -23.8, E = -0.26, N = -2.6, S = 8.8, H = 5.18, ORANGE = '#f3b18c', BAR = '#d9ae1c', m = (N + S) / 2;
        const low = (x, z, w, d) => box(x, 0, z, w, 1.9, d, ORANGE);
        const hoop = (x, k) => [box(x + k * 0.55, 2.75, m, 0.05, 0.04, 0.04, '#f2f0ea'), ...[-0.5, 0.5].map(a => box(x + k * 0.3, 2.8, m + a, 0.6, 0.05, 0.05, '#e6e2d6')), sign('hoop', x + k * 0.62, 2.55, m, 1.8, 1.05, k > 0 ? 90 : 270), box(x + k * 0.6, 2.55, m, 0.03, 1.05, 1.8, '#4a3230'), box(x + k * 0.88, 2.72, m, 0.45, 0.03, 0.45, '#c8372d')];
        const low4 = [low(W, m, 0.03, S - N), low(E, (N + 6.4) / 2, 0.03, 6.4 - N), low(E, 8.12, 0.03, 1.3), ...[[-22.1, -16.7], [-15.65, -4.25], [-3.2, -0.3]].map(([a, b]) => low((a + b) / 2, N, b - a, 0.03))];
        // wall bars between the doors of the north wall
        const bars = x => [...[-0.45, 0.45].map(a => box(x + a, 0, N + 0.12, 0.07, 2.6, 0.12, BAR)), ...row(12, i => box(x, 0.18 + i * 0.2, N + 0.14, 0.9, 0.035, 0.035, BAR))];
        return from(-23.92, -2.45, { wall: '#e9e4d8', ceiling: '#efede8', keep_furniture: false, items: [
            sign('court', (W + E) / 2, 0.025, m, E - W, S - N, 0, { flat: true }),
            // ribs of the ceiling slabs
            ...row(4, i => box(W + (i + 0.5) * (E - W) / 4, H - 0.42, m, 0.35, 0.41, S - N, '#f4f2ee')), ...row(40, i => box(W + 0.3 + i * (E - W - 0.6) / 39, H - 0.2, m, 0.09, 0.19, S - N, '#e6e3dc')),
            ...row(9, i => box(W + 1.5 + i * 2.55, 4.45, N + 0.1, 1.5, 0.07, 0.07, '#ffffff')),
            ...low4,
            hoop(W, 1), hoop(E, -1),
            ...[-21.2, -20.2, -19.2, -18.2, -8.4, -7.4, -6.4, -5.4].flatMap(bars),
            // brown grilles under the windows, piers between them, benches
            box((W + E) / 2, 0, S - 0.1, E - W, 1.0, 0.06, '#4a2a22'), sign('grille', (W + E) / 2, 0.02, S - 0.14, E - W, 0.96, 180),
            ...[-18.85, -13.2, -7.45].map(x => box(x, 0, S - 0.1, 0.75, 1.9, 0.12, ORANGE)),
            ...[-20.5, -11.5, -4.2].flatMap(x => [box(x, 0.38, S - 0.45, 2.8, 0.05, 0.28, BAR), ...[-1.2, 1.2].map(a => box(x + a, 0, S - 0.45, 0.06, 0.38, 0.24, '#5b4a1c'))]),
            // volleyball net across the middle
            sign('net', (W + E) / 2, 1.45, m, S - N - 1.6, 0.95, 90, { back: true }), ...[N + 0.7, S - 0.7].map(z => box((W + E) / 2, 0, z, 0.07, 2.45, 0.07, '#8f9398'))
        ].flat(2) });
    }

    // assembly hall: curtains of the stage and the windows, screen, covers on the chairs, low part at the back
    function assembly() {
        const S = 8.72, H = 5.18;
        return from(0.07, -2.45, { wall: '#ebe8e2', items: [
            box(11.05, 0, 3.1, 22.1, 0.015, 11.5, '#b99c80'),
            sign('stage', 2.15, 0.82, 3.0, 11.3, H - 0.82, 90, { back: true }), box(0.32, 1.75, 3.0, 0.05, 2.0, 3.2, '#f1f1ee'),
            ...[-1.2, 7.4].map(z => box(2.6, 0.8, z, 0.5, 0.75, 0.55, BLACK)),
            ...[2.8, 7.4, 12.0, 16.6].map(x => sign('drape', x, 0.06, S, 4.5, H - 0.1, 180)),
            box(20.8, 2.92, 3.1, 2.7, H - 2.92, 11.4, '#ebe8e2'), ...[0, 3, 6].map(z => box(20.8, 2.9, z, 0.57, 0.02, 0.57, '#ffffff')),
            sign('bunting', 11, 3.7, 0.5, 15, 0.26, 0, { back: true }), sign('bunting', 19.42, 2.95, 3.1, 11, 0.26, 270)
        ].flat() });
    }

    return { T406: hall4(), T413: computers(), T110: hall1(), T155: entrance(), T106: washing(), T121: passage(), T206: hall2(), T207: gym(), T208: assembly() };
})();
