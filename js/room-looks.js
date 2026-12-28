// Looks of rooms made by hand from the school's photos, in the form js/walk-look.js draws.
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
            // light floor boards, ceiling tiles of 0.6 m and six lamps
            ...row(14, i => box(0.3 + i * 0.4, 0, D / 2, 0.2, 0.016, 8.6, i % 3 ? '#cfc8bb' : '#c9c1b3')),
            ...row(9, i => box(0.45 + i * 0.6, H - 0.02, D / 2, 0.025, 0.01, 8.6, '#aaa8a4')),
            ...row(14, i => box(L / 2 + 0.05, H - 0.02, 0.45 + i * 0.6, 5.6, 0.01, 0.025, '#aaa8a4')),
            ...row(2, a => row(3, b => box(1.95 + a * 1.8, H - 0.03, 1.95 + b * 2.4, 0.57, 0.015, 0.57, '#ffffff'))),
            // blinds: dark stripes with gaps, so the yard still shows between them
            ...[1.65, 4.2, 7.0].flatMap(z => [box(0.14, H - 0.12, z, 0.08, 0.08, 2.2, '#565a64'), ...row(13, i => box(0.13, 0.86 + i * 0.155, z, 0.012, 0.075, 2.2, '#565a64'))])
        ];
        return { wall: '#e8e6e3', floor: '#d3ccbf', ceiling: '#dedbd6', keep_furniture: false, items };
    }

    return { T413: computers() };
})();
