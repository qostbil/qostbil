"""Floor plan drawings (SVG) from the hand redraw: walls, doors and windows as the 3D model gets them, with each
room's plan number, area, sizes and its name from js/room-names.js. Run: python3 tools/plan_sheets.py OUT_DIR
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
import floorplan_spec as spec
import plan_rooms
R = os.path.join(os.path.dirname(__file__), '..') + '/'
NAMES = dict(re.findall(r"'(T\d+)':\s*\"([^\"]*)\"", open(R + 'js/room-names.js').read()))
S = 22
WALL = '#8e2a2a'

def esc(t): return t.replace('&', '&amp;').replace('<', '&lt;')

def sheet(f, plan):
    blds = spec.F[f]
    xs, zs = [], []
    for k in blds:
        ox, oz = spec.ORIGIN[k]; W, D = spec.SIZE[k]; xs += [ox, ox + W]; zs += [oz, oz + D]
    X0, Z0 = min(xs) - 4, min(zs) - 6; X1, Z1 = max(xs) + 4, max(zs) + (8 if f == 1 else 4)
    P = lambda x, z: ((x - X0) * S, (z - Z0) * S)
    o = []
    for k, rooms in blds.items():
        ox, oz = spec.ORIGIN[k]; W, D = spec.SIZE[k]
        a, b = P(ox, oz)
        p = plan[k]; cx0, cz0 = ox + W / 2, oz + D / 2
        o.append(f'<rect x="{a:.1f}" y="{b:.1f}" width="{W*S:.1f}" height="{D*S:.1f}" fill="#fff"/>')
        for no_, area, rects, dims, kind in rooms:
            if kind == 'hall':
                for x0, z0, x1, z1 in rects:
                    a, b = P(ox + x0, oz + z0)
                    o.append(f'<rect x="{a:.1f}" y="{b:.1f}" width="{(x1-x0)*S:.1f}" height="{(z1-z0)*S:.1f}" fill="#eef3fb"/>')
        for x, z, w_, d_ in p['walls']:
            a, b = P(cx0 + x, cz0 + z)
            o.append(f'<rect x="{a:.1f}" y="{b:.1f}" width="{w_*S+0.4:.1f}" height="{d_*S+0.4:.1f}" fill="{WALL}"/>')
        for x, z, w_, d_, side in p['windows']:
            a, b = P(cx0 + x, cz0 + z)
            o.append(f'<rect x="{a:.1f}" y="{b:.1f}" width="{w_*S:.1f}" height="{d_*S:.1f}" fill="#fff" stroke="#3b6ea8" stroke-width="1"/>')
            if side in 'NS': o.append(f'<line x1="{a:.1f}" y1="{b+d_*S/2:.1f}" x2="{a+w_*S:.1f}" y2="{b+d_*S/2:.1f}" stroke="#3b6ea8" stroke-width="1"/>')
            else: o.append(f'<line x1="{a+w_*S/2:.1f}" y1="{b:.1f}" x2="{a+w_*S/2:.1f}" y2="{b+d_*S:.1f}" stroke="#3b6ea8" stroke-width="1"/>')
        for x, z, w_, d_ in p['doors']:                    # door: the opening, its leaf and swing
            a, b = P(cx0 + x, cz0 + z)
            o.append(f'<rect x="{a:.1f}" y="{b:.1f}" width="{w_*S:.1f}" height="{d_*S:.1f}" fill="#fff"/>')
            if w_ >= d_:
                L = w_ * S; hx, hy = a, b + d_ * S
                o.append(f'<path d="M{hx:.1f},{hy:.1f} L{hx:.1f},{hy+L:.1f} A{L:.1f},{L:.1f} 0 0 0 {hx+L:.1f},{hy:.1f}" fill="none" stroke="#c0392b" stroke-width="1.1"/>')
            else:
                L = d_ * S; hx, hy = a + w_ * S, b
                o.append(f'<path d="M{hx:.1f},{hy:.1f} L{hx+L:.1f},{hy:.1f} A{L:.1f},{L:.1f} 0 0 1 {hx:.1f},{hy+L:.1f}" fill="none" stroke="#c0392b" stroke-width="1.1"/>')
        # stairs
        for no, area, rects, dims, kind in rooms:
            if kind != 'stair': continue
            x0, z0, x1, z1 = rects[0]; along_z = (z1 - z0) > (x1 - x0)
            n = 12
            for i in range(1, n):
                if along_z:
                    zz = z0 + (z1 - z0) * i / n; a, b = P(ox + x0, oz + zz); c, d = P(ox + x1, oz + zz)
                else:
                    xx = x0 + (x1 - x0) * i / n; a, b = P(ox + xx, oz + z0); c, d = P(ox + xx, oz + z1)
                o.append(f'<line x1="{a:.1f}" y1="{b:.1f}" x2="{c:.1f}" y2="{d:.1f}" stroke="#777" stroke-width="1"/>')
            if along_z:
                xm = (x0 + x1) / 2; a, b = P(ox + xm, oz + z0); c, d = P(ox + xm, oz + z1)
            else:
                zm = (z0 + z1) / 2; a, b = P(ox + x0, oz + zm); c, d = P(ox + x1, oz + zm)
            o.append(f'<line x1="{a:.1f}" y1="{b:.1f}" x2="{c:.1f}" y2="{d:.1f}" stroke="#777" stroke-width="1.4"/>')
        # labels
        nm = {r['no']: NAMES.get(r['id']) for r in p['rooms']}
        nm.update({m: v for key, v in list(nm.items()) for m in key.split('+')})
        merged = {m: key for key in nm if '+' in key for m in key.split('+')}
        for no, area, rects, dims, kind in rooms:
            orig = no
            if no in merged and merged[no].split('+')[0] != no: continue
            if no in merged: area = next(r['area'] for r in p['rooms'] if r['no'] == merged[no]); no = merged[no].replace('+', ', ')
            big = max(rects, key=lambda r: (r[2] - r[0]) * (r[3] - r[1]))
            x0, z0, x1, z1 = big; w_, d_ = (x1 - x0) * S, (z1 - z0) * S
            cx, cz = P(ox + (x0 + x1) / 2, oz + (z0 + z1) / 2)
            small = w_ < 50 or d_ < 34
            fs = 9 if small else 12
            lines = [(f'<tspan font-weight="700" fill="#1d3557">{no}</tspan> <tspan fill="#333">{area} м²</tspan>', fs)]
            n = 'Баспалдақ' if kind == 'stair' else nm.get(merged.get(orig, orig))
            if n and not small:
                maxc = max(6, int(w_ / 6.2))
                words, cur, rows = n.split(), '', []
                for wd in words:
                    if len(cur) + len(wd) + 1 > maxc and cur: rows.append(cur); cur = wd
                    else: cur = (cur + ' ' + wd).strip()
                rows.append(cur)
                for rw in rows[:3]: lines.append((f'<tspan fill="#0b6e4f" font-weight="600">{esc(rw)}</tspan>', 10))
            if dims and not small: lines.append((f'<tspan fill="#555">{dims} м</tspan>', 10))
            total = sum(l[1] + 2 for l in lines); y = cz - total / 2 + lines[0][1]
            for txt, sz in lines:
                o.append(f'<text x="{cx:.1f}" y="{y:.1f}" font-size="{sz}" text-anchor="middle">{txt}</text>'); y += sz + 2
        # overall dimensions
        def dimline(xa, za, xb, zb, txt, side):
            a, b = P(xa, za); c, d = P(xb, zb)
            o.append(f'<line x1="{a:.1f}" y1="{b:.1f}" x2="{c:.1f}" y2="{d:.1f}" stroke="#111" stroke-width="1"/>')
            for (p, q) in ((a, b), (c, d)):
                if za == zb: o.append(f'<line x1="{p:.1f}" y1="{q-5:.1f}" x2="{p:.1f}" y2="{q+5:.1f}" stroke="#111" stroke-width="1.2"/>')
                else: o.append(f'<line x1="{p-5:.1f}" y1="{q:.1f}" x2="{p+5:.1f}" y2="{q:.1f}" stroke="#111" stroke-width="1.2"/>')
            mx, my = (a + c) / 2, (b + d) / 2
            if za == zb: o.append(f'<text x="{mx:.1f}" y="{my-4:.1f}" font-size="13" font-weight="700" text-anchor="middle">{txt}</text>')
            else: o.append(f'<text x="{mx-5:.1f}" y="{my:.1f}" font-size="13" font-weight="700" text-anchor="middle" transform="rotate(-90 {mx-5:.1f} {my:.1f})">{txt}</text>')
        if k == 'block1':
            dimline(ox, oz - 2, ox + W, oz - 2, '48.85 м', 'N'); dimline(ox - 2, oz, ox - 2, oz + D, '18.90 м', 'W')
        if k == 'addition':
            dimline(ox, oz - 2, ox + W, oz - 2, '≈15.0 м', 'N')
        if k == 'block2':
            dimline(ox, oz - 2, ox + W, oz - 2, '≈12.65 м', 'N'); dimline(ox + W + 2, oz, ox + W + 2, oz + D, '≈55.4 м', 'E')
    if f == 1:
        ox, oz = spec.ORIGIN['block1']
        for nm_, (x0, z0, x1, z1) in spec.PORCH.items():
            a, b = P(ox + x0, oz + z0)
            o.append(f'<rect x="{a:.1f}" y="{b:.1f}" width="{(x1-x0)*S:.1f}" height="{(z1-z0)*S:.1f}" fill="#f4f4f4" stroke="#555" stroke-width="1.2"/>')
            for i in range(1, 6 if nm_ == 'steps' else 1):
                zz = z0 + (z1 - z0) * i / 6; p, q = P(ox + x0, oz + zz); p2, _ = P(ox + x1, oz + zz)
                o.append(f'<line x1="{p:.1f}" y1="{q:.1f}" x2="{p2:.1f}" y2="{q:.1f}" stroke="#999"/>')
        a, b = P(ox + 43.7, oz + 21.6)
        o.append(f'<text x="{a:.1f}" y="{b:.1f}" font-size="11" text-anchor="middle" fill="#444">Кіреберіс баспалдағы 14.00 × 4.50 м</text>')
        a, b = P(ox + 51.9, oz + 22)
        o.append(f'<text x="{a:.1f}" y="{b:.1f}" font-size="10" fill="#444" transform="rotate(-90 {a:.1f} {b:.1f})">пандус 6.20×1.85</text>')
    Wp, Hp = (X1 - X0) * S, (Z1 - Z0) * S + 70
    hh = {1: 'h = 2.85 (1-корпус), 2.90 (2-корпус)', 2: 'h = 3.05 (1-корпус), 2.95 (2-корпус)', 3: 'h = 2.95', 4: 'h = 2.95'}[f]
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{Wp:.0f}" height="{Hp:.0f}" font-family="Arial, sans-serif">
<rect width="100%" height="100%" fill="#fff"/>
<text x="16" y="28" font-size="22" font-weight="700">{f}-қабат · Қобыланды батыр даңғылы 31 · кадастр жоспары бойынша қайта сызылды (М 1:200, 2019)</text>
<text x="16" y="50" font-size="13" fill="#444">Нөмір мен аудан — сызбадағыдай; жасыл — бөлменің атауы (тізімнен); өлшемдер метрмен; қызыл доға — есік. Бөлменің биіктігі {hh}.</text>
<g transform="translate(0,60)">{''.join(o)}</g></svg>'''

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '.'
    plans = plan_rooms.floors()
    for f in spec.F:
        open(os.path.join(out, f'{f}-qabat.svg'), 'w').write(sheet(f, plans[f]))
