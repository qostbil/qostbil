"""Rooms, walls, doors and windows of every floor, from the hand redraw in tools/floorplan_spec.py.

Rooms are the spec's rectangles; walls are whatever the building leaves between them. Doors come from the
spec too (read off the plans by eye). Windows are read off the plan photos (tools/floorplans/floorN.png): each photo
is straightened to the building's size, and where an outer wall has a gap on the plan, there is a window (block2: see widen).
Writes js/floors.js. Run: python3 tools/plan_rooms.py
"""
import json, os, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
import floorplan_spec as S

ROOT = os.path.join(os.path.dirname(__file__), '..')
RES = 10                        # grid cells per metre
PX = 20                         # straightened photo, pixels per metre
OUTER = {'block1': 0.6, 'addition': 0.5, 'block2': 0.6}
WINDOW_W = 2.0      # block2, measured on the facade photo against the 12.75 m height of its four floors
# the assembly hall: the plan draws three windows running behind the orange frame by the entrance, the front photo has them end before it,
# so these four follow the photo: left edges from the middle of block 1
HALL_WINDOWS = [0.8, 5.4, 10.0, 14.6]
# block2's west side behind the connecting block on floors 1-2 (metres from its top): no windows there
HIDDEN_W = (S.ORIGIN['addition'][1] - S.ORIGIN['block2'][1], S.ORIGIN['addition'][1] - S.ORIGIN['block2'][1] + S.SIZE['addition'][1])


def perspective_coeffs(dst, src):
    A, B = [], []
    for (x, y), (u, v) in zip(dst, src):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.append(u)
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); B.append(v)
    return np.linalg.solve(np.array(A, float), np.array(B, float)).tolist()


def plan_walls(f, k):
    """Wall pixels of the plan photo, straightened to the building at PX pixels per metre."""
    W, D = S.SIZE[k]; ow, oh = round(W * PX), round(D * PX)
    im = Image.open(os.path.join(ROOT, f'tools/floorplans/floor{f}.png')).convert('RGB')
    im = im.transform((ow, oh), Image.PERSPECTIVE, perspective_coeffs([(0, 0), (ow, 0), (ow, oh), (0, oh)], S.CORNERS[f][k]), Image.BICUBIC)
    a = np.asarray(im).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    red = ((r - g) >= 25) & ((r - b) >= 15)
    dark = ((r + g + b) < 260) & ((r - b) >= 8) & ((r - g) >= 8)
    return red | dark


def gaps(present, step, lo, hi, close=0.2):
    """Runs (metres) where `present` is False, small breaks of wall (door ticks, text) bridged."""
    runs, i, n = [], 0, len(present)
    while i < n:
        if not present[i]:
            j = i
            while j < n and not present[j]: j += 1
            runs.append([i * step, j * step]); i = j
        else: i += 1
    out = []
    for a0, a1 in runs:
        if out and a0 - out[-1][1] <= close: out[-1][1] = a1
        else: out.append([a0, a1])
    return [(a0, a1) for a0, a1 in out if lo <= a1 - a0 <= hi]


def sample(mask, x0, z0, x1, z1):
    """Is there wall pixel anywhere in this rectangle (metres)?"""
    h, w = mask.shape
    a, b = max(0, int(x0 * PX)), max(0, int(z0 * PX)); c, d = min(w, int(np.ceil(x1 * PX))), min(h, int(np.ceil(z1 * PX)))
    return c > a and d > b and bool(mask[b:d, a:c].any())


def faces(ra, rb, lim=0.85):
    """Shared wall between two rectangles: (axis, wall from, wall to, span from, span to) or None.
    axis 'x' = the wall runs along x (rooms one above the other)."""
    ax0, az0, ax1, az1 = ra; bx0, bz0, bx1, bz1 = rb
    for (p1, q0), axis in (((ax1, bx0), 'z'), ((bx1, ax0), 'z'), ((az1, bz0), 'x'), ((bz1, az0), 'x')):
        g = q0 - p1
        if not (0 < g <= lim): continue
        if axis == 'z': s0, s1 = max(az0, bz0), min(az1, bz1)
        else: s0, s1 = max(ax0, bx0), min(ax1, bx1)
        if s1 - s0 >= 0.6: return axis, p1, q0, s0, s1
    return None


def contains(big, small): return big[0] <= small[0] and big[1] <= small[1] and big[2] >= small[2] and big[3] >= small[3]


def widen(found, rects, W, side):
    """The plan is a sketch as far as windows go. On the facade photo block2's windows are all about WINDOW_W wide, so
    the plan's full windows grow to that around their centre, inside their room and with a pier to the next one."""
    out = []
    for i, (a0, a1) in enumerate(found):
        c = (a0 + a1) / 2
        room = [r for r in rects if r[1] < c < r[3] and (r[0] < 0.8 if side == 'W' else r[2] > W - 0.8)]
        lo = max([r[1] + 0.2 for r in room] + ([(found[i - 1][1] + a0) / 2 + 0.25] if i else []), default=a0)
        hi = min([r[3] - 0.2 for r in room] + ([(a1 + found[i + 1][0]) / 2 - 0.25] if i + 1 < len(found) else []), default=a1)
        if a1 - a0 >= 1.35: a0, a1 = min(a0, max(lo, c - WINDOW_W / 2)), max(a1, min(hi, c + WINDOW_W / 2))
        out.append((round(a0 / 0.05) * 0.05, round(a1 / 0.05) * 0.05))
    return out


def build(f, k):
    W, D = S.SIZE[k]; nx, nz = round(W * RES), round(D * RES)
    rooms = [list(r) for r in S.F[f][k]]
    no = [r[0] for r in rooms]
    mask = plan_walls(f, k)
    solid = np.ones((nz, nx), bool)
    owner = -np.ones((nz, nx), int)
    C = lambda v: int(round(v * RES))
    rects = [(i, rc) for i, r in enumerate(rooms) for rc in r[2]]
    for i, rc in sorted(rects, key=lambda t: -(t[1][2] - t[1][0]) * (t[1][3] - t[1][1])):   # big first, nested ones on top
        solid[C(rc[1]):C(rc[3]), C(rc[0]):C(rc[2])] = False
        owner[C(rc[1]):C(rc[3]), C(rc[0]):C(rc[2])] = i
    # nested rooms (a room inside a bigger one) get a thin wall of their own
    for i, rc in rects:
        for j, big in rects:
            if i != j and contains(big, rc) and big != rc:
                x0, z0, x1, z1 = C(rc[0]), C(rc[1]), C(rc[2]), C(rc[3])
                ring = np.zeros_like(solid); ring[z0:z1, x0:x1] = True; ring[z0 + 1:z1 - 1, x0 + 1:x1 - 1] = False
                solid |= ring; owner[ring] = -1
                break
    doors, opened = [], []

    def cut(axis, p1, q0, a0, a1, leaf=True):
        if axis == 'z': solid[C(a0):C(a1), max(C(p1) - 1, 0):C(q0) + 1] = False; r = [p1, a0, q0 - p1, a1 - a0]
        else: solid[max(C(p1) - 1, 0):C(q0) + 1, C(a0):C(a1)] = False; r = [a0, p1, a1 - a0, q0 - p1]
        (doors if leaf else opened).append([round(r[0] - W / 2, 2), round(r[1] - D / 2, 2), round(r[2], 2), round(r[3], 2)])

    group = {n: g[0] for g in S.MERGE.get(f, {}).get(k, []) for n in g}
    pairs_open = {frozenset(p) for p in S.OPEN.get(f, {}).get(k, [])}
    for ii, (i, ra) in enumerate(rects):              # merged rooms and open pairs: no wall between them
        for j, rb in rects[ii + 1:]:
            fc = i != j and faces(ra, rb)
            if fc and (group.get(no[i]) and group.get(no[i]) == group.get(no[j]) or frozenset((no[i], no[j])) in pairs_open):
                axis, p1, q0, s0, s1 = fc; cut(axis, p1, q0, s0, s1, leaf=False)
    # doors as read off the plans: on the wall the two rooms share, centred where the plan has it
    for a, b, at in S.DOORS.get(f, {}).get(k, []):
        if group.get(a) and group.get(a) == group.get(b): continue
        ia, ib = no.index(a), no.index(b); hit = None
        for ra in rooms[ia][2]:
            for rb in rooms[ib][2]:
                fc = faces(ra, rb)
                if fc and fc[3] - 0.05 <= at <= fc[4] + 0.05: hit = fc
                for big, small in ((ra, rb), (rb, ra)):       # one room inside the other: its own thin wall
                    if contains(big, small) and big != small:
                        x0, z0, x1, z1 = small
                        sides = [('x', z0, x0, x1), ('x', z1, x0, x1)] if x0 < at < x1 else [('z', x0, z0, z1), ('z', x1, z0, z1)]
                        for axis, p, lo, hi in sides:
                            if p not in ((big[1], big[3]) if axis == 'x' else (big[0], big[2])):
                                hit = (axis, p - 0.1, p + 0.1, lo, hi); break
        assert hit, f'floor {f} {k}: no wall between {a} and {b} at {at}'
        axis, p1, q0, s0, s1 = hit; w = min(0.9, s1 - s0 - 0.1)
        c = min(max(at, s0 + w / 2 + 0.05), s1 - w / 2 - 0.05)
        cut(axis, p1, q0, c - w / 2, c + w / 2)
    # windows and outside doors: gaps in the outer walls of the plan
    t = OUTER[k]; windows = []
    skip = {'block1': 'E', 'addition': 'WE', 'block2': 'NS'}[k]          # block2's end walls are blank
    for side in 'NSWE':
        if side in skip: continue
        L = W if side in 'NS' else D; step = 0.05; ts = np.arange(0, L, step)
        band = {'N': (0.15, 0.45), 'S': (D - 0.45, D - 0.15), 'W': (0.15, 0.45), 'E': (W - 0.45, W - 0.15)}[side]
        pres = [sample(mask, u, band[0], u + step, band[1]) if side in 'NS' else sample(mask, band[0], u, band[1], u + step) for u in ts]
        found = [g for g in gaps(pres, step, 0.5, 4.5, close=0.1) if g[0] >= 0.4 and g[1] <= L - 0.4]
        if k == 'block2' and side == 'W' and f <= 2: found = [g for g in found if not HIDDEN_W[0] - 0.5 < g[0] < HIDDEN_W[1]]
        if k == 'block2': found = widen(found, [rc for _, rc in rects], W, side)
        if (f, k, side) == (2, 'block1', 'S'): found += [(W / 2 + x, W / 2 + x + 4.0) for x in HALL_WINDOWS]
        for a0, a1 in found:
            if side == 'N': r = [a0, 0, a1 - a0, t]
            elif side == 'S': r = [a0, D - t, a1 - a0, t]
            elif side == 'W': r = [0, a0, t, a1 - a0]
            else: r = [W - t, a0, t, a1 - a0]
            solid[C(r[1]):C(r[1] + r[3]), C(r[0]):C(r[0] + r[2])] = False
            windows.append([round(r[0] - W / 2, 2), round(r[1] - D / 2, 2), round(r[2], 2), round(r[3], 2), side])
    for room, side, at in S.OUTSIDE.get(f, {}).get(k, []):     # doors to the street
        windows[:] = [w for w in windows if not (w[4] == side and (w[0] + W / 2 if side in 'NS' else w[1] + D / 2) < at + 1.2
                                                 and (w[0] + W / 2 + w[2] if side in 'NS' else w[1] + D / 2 + w[3]) > at - 1.2)]
        lim = {'N': (0, t + 0.3), 'S': (D - t - 0.3, D), 'W': (0, t + 0.3), 'E': (W - t - 0.3, W)}[side]
        cut('x' if side in 'NS' else 'z', lim[0], lim[1], at - 0.7, at + 0.7)
    for kk, side, a0, a1 in S.PASSAGES.get(f, []):
        if kk != k: continue
        if side == 'E': cut('z', W - t - 0.3, W, a0, a1)
        elif side == 'W': cut('z', 0, t + 0.3, a0, a1)
    # walls: the solid cells as rectangles
    walls = []
    open_runs = {}
    for y in range(nz + 1):
        runs = set()
        if y < nz:
            row = solid[y]; x = 0
            while x < nx:
                if row[x]:
                    s = x
                    while x < nx and row[x]: x += 1
                    runs.add((s, x))
                x += 1
        for run in list(open_runs):
            if run not in runs:
                y0 = open_runs.pop(run)
                walls.append([round(run[0] / RES - W / 2, 2), round(y0 / RES - D / 2, 2), round((run[1] - run[0]) / RES, 2), round((y - y0) / RES, 2)])
        for run in runs: open_runs.setdefault(run, y)
    # rooms: merged ones as one, each with its 0.5 m floor grid for furniture
    out, done = [], set()
    for i, (n, area, rcs, dims, kind) in enumerate(rooms):
        if n in done: continue
        members = [m for g in S.MERGE.get(f, {}).get(k, []) if n in g for m in g] or [n]
        done.update(members)
        idx = [no.index(m) for m in members]
        cells = np.isin(owner, idx) & ~solid
        zz, xx = np.nonzero(cells)
        if not len(zz): continue
        cz, cx = zz // 5, xx // 5
        gx0, gz0, gw, gh = cx.min(), cz.min(), cx.max() - cx.min() + 1, cz.max() - cz.min() + 1
        cnt = np.zeros((gh, gw), int); np.add.at(cnt, (cz - gz0, cx - gx0), 1)
        bits = ''.join('1' if v > 12 else '0' for v in cnt.ravel()); bits += '0' * (-len(bits) % 4)
        big = max(rcs, key=lambda r: (r[2] - r[0]) * (r[3] - r[1]))
        out.append({'id': S.IDS[f'{f}/{k}/{group.get(n) or n}'], 'no': '+'.join(members), 'kind': kind,
                    'x': round((big[0] + big[2]) / 2 - W / 2, 2), 'z': round((big[1] + big[3]) / 2 - D / 2, 2),
                    'area': round(sum(rooms[j][1] for j in idx), 1),
                    'g': [round(gx0 * 0.5 - W / 2, 2), round(gz0 * 0.5 - D / 2, 2), int(gw), format(int(bits, 2), 'x').zfill(len(bits) // 4)]})
    return {'walls': walls, 'windows': windows, 'doors': doors, 'open': opened, 'rooms': out}


def floors():
    return {f: {k: build(f, k) for k in S.F[f]} for f in S.F}


if __name__ == '__main__':
    fl = floors()
    for f in fl:
        for k, b in fl[f].items():
            print(f'floor {f} {k}: {len(b["walls"])} walls, {len(b["windows"])} windows, {len(b["doors"])} doors, {len(b["open"])} openings, {len(b["rooms"])} rooms')
    with open(os.path.join(ROOT, 'js/floors.js'), 'w') as fh:
        fh.write('// Rooms per floor, from the hand redraw of the cadastral floor plans (tools/floorplan_spec.py, tools/plan_rooms.py).\n')
        fh.write('// floor -> building -> walls/windows/doors as [x, z, width, depth] (metres from the building centre,\n')
        fh.write('// top-left corner; windows add the side N/E/S/W) and rooms {id, no, x, z, area, g}: no is the plan number,\n')
        fh.write('// g the room floor on a 0.5 m grid as [x0, z0, columns, hex], one bit per cell, row by row.\n')
        fh.write('window.BIL_FLOORS = ' + json.dumps(fl, separators=(',', ':'), ensure_ascii=False) + ';\n')
