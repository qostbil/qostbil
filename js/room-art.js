// Pictures on the walls of the school (maps, boards, curtains, the gym's floor), drawn here so that no photo is needed.
// name -> draw(ctx, w, h), in units of 1 cm; js/room-looks.js hangs them ({ type: 'sign', art: name }). From the photos of Dec 29.
// Portraits on the wall of fame and in the trophy case are left out on purpose: they show real pupils.
window.BIL_ROOM_ART = (() => {
    const rect = (c, x, y, w, h, color) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
    const oval = (c, x, y, rx, ry, color) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
    const poly = (c, pts, color) => { c.fillStyle = color; c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.fill(); };
    const line = (c, pts, color, w = 1) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); };
    const text = (c, s, x, y, size, color, max, font = 'bold', family = 'Inter, Arial, sans-serif') => {
        c.fillStyle = color; c.font = `${font} ${size}px ${family}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(s, x, y, max);
    };
    const pill = (c, x, y, w, h, r, color) => { c.fillStyle = color; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.fill(); };
    // boards of wood with a light grain
    const wood = (base, dark) => (c, w, h) => {
        rect(c, 0, 0, w, h, base);
        c.globalAlpha = 0.25;
        for (let i = 0; i < w; i += 1.7) rect(c, i, 0, 0.3 + (i * 7 % 5) / 6, h, dark);
        c.globalAlpha = 0.6;
        for (let i = 0; i < w; i += 40) rect(c, i, 0, 0.6, h, dark);
        c.globalAlpha = 1;
    };
    const quote = (color, ...lines) => (c, w, h) => {
        pill(c, 0, 0, w, h, h / 2, '#e9e9ee');
        lines.forEach((s, i) => text(c, s, w / 2, h * (i + 0.5 + 0.12 * (0.5 - i)) / lines.length, h * 0.42, color, w - 14, 'italic bold', 'Georgia, serif'));
    };
    // a gold ornament of mirrored horns
    const horn = (c, x, y, s, color) => {
        c.strokeStyle = color; c.lineWidth = s * 0.16; c.lineCap = 'round';
        [-1, 1].forEach(k => { c.beginPath(); c.moveTo(x, y + s * 0.5); c.bezierCurveTo(x, y - s * 0.6, x + k * s * 0.8, y - s * 0.6, x + k * s * 0.7, y); c.bezierCurveTo(x + k * s * 0.6, y + s * 0.3, x + k * s * 0.3, y + s * 0.1, x + k * s * 0.42, y - s * 0.1); c.stroke(); });
    };
    const folds = (c, x, y, w, h, color, shade, step) => { rect(c, x, y, w, h, color); for (let i = x; i < x + w; i += step) { const g = c.createLinearGradient(i, 0, i + step, 0); g.addColorStop(0, shade); g.addColorStop(0.5, 'rgba(255,255,255,0.05)'); g.addColorStop(1, shade); rect(c, i, y, step, h, g); } };

    // outlines of the land: longitude, latitude (Natural Earth, public domain)
    const LAND = [[-68,-54,-65,-55,-69,-55,-75,-53,-68,-54],[173,-41,174,-41,173,-44,169,-47,167,-46,173,-41],[175,-36,179,-38,175,-42,173,-35,175,-36],[180,-17,179,-16,180,-17],[50,-14,47,-25,44,-25,44,-16,49,-12,50,-14],[144,-14,153,-26,153,-31,150,-37,146,-39,141,-38,138,-34,137,-35,138,-33,136,-35,131,-31,118,-35,115,-34,116,-32,113,-26,114,-22,121,-20,126,-14,130,-15,132,-11,136,-12,135,-15,140,-18,142,-11,144,-14],[134,-1,135,-3,138,-2,145,-4,151,-11,145,-8,143,-9,138,-8,138,-5,133,-4,132,-3,134,-2,131,-1,134,-1],[125,1,120,0,121,-1,123,-1,122,-2,123,-5,121,-3,119,-5,120,1,125,1],[106,-6,103,-4,95,5,104,0,106,-3,106,-6],[118,2,119,1,116,-4,110,-3,109,0,110,2,117,7,119,5,118,2],[141,37,140,35,136,33,131,34,132,33,130,31,129,33,139,38,140,41,142,40,141,37],[-56,51,-53,49,-53,47,-59,48,-56,51],[-3,59,-3,56,2,53,1,51,-5,50,-3,51,-5,52,-5,53,-3,54,-6,57,-3,59],[-15,66,-14,65,-19,63,-24,66,-15,66],[180,69,190,66,187,64,181,66,180,65,180,65,177,65,179,62,164,60,162,55,157,51,156,57,164,63,160,61,157,61,155,59,142,59,135,55,140,54,141,52,138,46,128,40,129,35,126,34,125,40,121,39,122,41,118,39,119,37,122,37,119,35,122,32,122,28,116,23,110,20,109,22,106,20,109,13,105,9,100,13,99,9,103,6,104,1,101,3,98,8,97,17,94,16,91,23,87,21,80,16,80,10,78,8,73,21,70,21,66,25,57,26,48,30,52,24,56,26,60,22,55,17,43,13,43,17,35,30,34,28,32,30,37,19,43,12,45,10,51,12,51,11,48,4,39,-5,41,-15,35,-20,35,-24,33,-26,32,-29,28,-33,20,-35,12,-18,14,-11,9,-1,9,4,4,6,-9,5,-17,12,-17,22,-6,36,10,37,11,37,10,34,19,30,22,33,34,31,36,37,28,37,26,39,34,42,42,42,37,45,39,47,35,46,36,45,34,44,31,47,28,43,29,41,23,40,24,38,22,36,20,42,13,46,13,44,18,40,17,40,16,38,9,44,3,43,-2,37,-9,37,-9,43,-1,44,-1,46,-5,49,8,54,9,57,11,58,10,55,11,54,20,54,22,57,24,57,23,59,29,60,21,61,22,63,25,65,22,66,18,63,17,61,19,60,16,56,13,55,10,59,6,59,6,63,19,70,25,71,40,68,40,66,33,67,37,64,37,65,44,66,43,69,46,68,46,67,54,69,60,68,61,70,69,68,67,71,73,73,74,68,72,66,75,68,73,71,75,73,76,71,81,72,81,74,104,78,114,76,109,74,127,74,131,71,140,71,140,73,161,69,179,69,180,69],[180,72,180,71,180,72],[-91,69,-87,67,-86,70,-83,70,-81,68,-93,62,-95,59,-92,57,-82,55,-80,51,-79,53,-80,55,-77,57,-79,59,-78,62,-74,62,-70,61,-68,58,-65,60,-56,52,-60,50,-66,50,-71,47,-65,49,-64,46,-60,46,-65,44,-66,44,-64,45,-67,45,-71,43,-70,42,-76,39,-76,37,-76,39,-76,36,-81,31,-80,25,-84,30,-97,28,-98,22,-96,19,-92,19,-90,21,-87,22,-89,16,-83,15,-84,11,-81,9,-77,9,-72,12,-72,9,-70,12,-68,11,-62,11,-57,6,-51,4,-50,0,-40,-3,-36,-5,-35,-7,-39,-13,-41,-22,-48,-25,-54,-34,-58,-34,-57,-37,-65,-41,-63,-43,-67,-46,-66,-48,-69,-51,-68,-52,-71,-54,-75,-52,-76,-49,-74,-47,-76,-47,-73,-42,-74,-43,-70,-20,-76,-15,-81,-6,-80,-3,-81,-1,-77,4,-78,8,-81,7,-86,10,-87,13,-103,18,-114,32,-115,30,-109,23,-112,25,-117,33,-121,35,-124,40,-125,48,-123,47,-123,49,-127,51,-134,58,-147,61,-152,59,-151,61,-158,56,-165,54,-157,59,-162,59,-166,61,-161,65,-168,66,-162,66,-167,68,-157,71,-137,69,-128,70,-109,67,-106,69,-96,67,-94,69,-96,70,-95,72,-91,69],[-114,73,-108,72,-108,73,-107,73,-101,70,-102,69,-116,69,-117,70,-112,70,-119,72,-114,73],[-87,73,-72,72,-68,70,-67,69,-69,69,-62,67,-64,65,-68,66,-65,63,-69,64,-66,62,-78,64,-74,65,-73,68,-79,70,-89,70,-90,72,-87,73],[-120,71,-126,72,-124,74,-125,74,-118,74,-116,73,-120,71],[-108,76,-106,75,-118,75,-108,76],[58,71,52,71,56,75,69,77,58,74,55,72,58,71],[-95,77,-80,75,-92,75,-97,77,-95,77],[18,80,22,79,16,77,10,80,18,80],[100,79,91,80,96,81,100,79],[-87,80,-91,78,-97,80,-92,81,-87,80],[-68,83,-62,82,-77,79,-75,79,-81,76,-89,76,-88,78,-85,78,-88,78,-85,79,-87,80,-82,80,-92,82,-68,83],[-27,84,-21,83,-31,82,-12,81,-20,80,-18,80,-20,79,-18,77,-22,77,-19,74,-25,72,-22,71,-26,71,-26,70,-22,70,-40,65,-43,60,-48,61,-52,64,-54,67,-51,70,-55,70,-51,71,-56,72,-55,73,-59,76,-69,76,-71,77,-67,77,-73,78,-66,79,-68,80,-63,82,-27,84]];
    const PINE = '#e0c23f';

    return {
        oak: wood('#8a6139', '#54371c'),
        ash: wood('#b7a792', '#8d7c68'),
        map(c, w, h) {
            wood('#8a6139', '#54371c')(c, w, h);
            const X = lon => w * (0.5 + (lon - 10) / 360 * 0.93), Y = lat => h * (0.47 - lat / 180 * 0.78);
            const shades = ['#e8e2d6', '#c99a5c', '#6f7f8e', '#d9c7a4', '#a9793f', '#8fa0ab'];
            [true, false].forEach(glow => LAND.forEach((p, i) => {
                c.save();
                if (glow) { c.shadowColor = '#fff6d8'; c.shadowBlur = 26; }
                c.beginPath();
                for (let k = 0; k < p.length; k += 2) c[k ? 'lineTo' : 'moveTo'](X(p[k]), Y(p[k + 1]));
                c.closePath(); c.fillStyle = glow ? '#fff3cf' : shades[i % 6]; c.fill();
                c.restore();
            }));
            // Kazakhstan stands out in blue
            poly(c, [[47, 48], [52, 51], [61, 51], [62, 54], [70, 55], [77, 54], [80, 51], [87, 49], [82, 45], [80, 42], [70, 42], [66, 43], [58, 45], [56, 41], [52, 42], [51, 46]].map(([a, b]) => [X(a), Y(b)]), '#3f7fa8');
        },
        emblem(c, w, h) {
            oval(c, w / 2, h / 2, w / 2, h / 2, '#b8891f'); oval(c, w / 2, h / 2, w * 0.43, h * 0.43, '#e3bd4e');
            for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; line(c, [[w / 2 + Math.cos(a) * w * 0.12, h / 2 + Math.sin(a) * h * 0.12], [w / 2 + Math.cos(a) * w * 0.4, h / 2 + Math.sin(a) * h * 0.4]], '#a87a18', 0.7); }
            oval(c, w / 2, h / 2, w * 0.14, h * 0.14, '#2f9fc0'); line(c, [[w * 0.36, h / 2], [w * 0.64, h / 2]], '#f3dc8d', 1); line(c, [[w / 2, h * 0.36], [w / 2, h * 0.64]], '#f3dc8d', 1);
            text(c, 'QAZAQSTAN', w / 2, h * 0.86, h * 0.09, '#7d5a10', w * 0.5);
        },
        // the flag hanging in folds from its pole
        flag(c, w, h) {
            c.beginPath(); c.moveTo(w * 0.42, 0); c.lineTo(w * 0.56, 0); c.quadraticCurveTo(w * 0.7, h * 0.5, w, h * 0.94); c.lineTo(w * 0.5, h); c.lineTo(w * 0.2, h * 0.96); c.quadraticCurveTo(w * 0.4, h * 0.5, w * 0.42, 0); c.clip();
            folds(c, 0, 0, w, h, '#17a3b5', 'rgba(0,40,60,0.45)', 9); rect(c, 0, h * 0.93, w, h, '#d8b04a');
        },
        anthem(c, w, h) { rect(c, 0, 0, w, h, '#1f55c4'); text(c, 'ГИМН', w / 2, 14, 9, '#ffffff'); for (let i = 0; i < 26; i++) if (i % 9 !== 8) { const l = 34 + i * 17 % 13; rect(c, (w - l) / 2, 26 + i * 6, l, 1.6, '#c9d8f7'); } },
        amanat(c, w, h) {
            rect(c, 0, 0, w, h, '#12908e'); rect(c, 5, 5, w - 10, h * 0.27, '#ffffff'); rect(c, 5, h * 0.27 + 5, w - 10, h * 0.55, '#c4e8ea');
            ['Отбасы, әйелдер және балалардың', 'құқықтарын қорғау мәселелері бойынша', '«AMANAT 111» БІРІҢҒАЙ', 'МЕМЛЕКЕТТІК БАЙЛАНЫС ОРТАЛЫҒЫ'].forEach((s, i) => text(c, s, w / 2, 15 + i * 11, 7, '#23333a', w - 18));
            text(c, '111', w / 2, h * 0.47, 36, '#12908e'); text(c, 'нөміріне хабарлас', w / 2, h * 0.61, 10, '#12908e', w - 20); text(c, 'Қоңырау шалу тегін!', w / 2, h * 0.72, 11, '#d2263c', w - 20);
            text(c, '111', w * 0.8, h * 0.92, 15, '#ffffff');
        },
        tv(c, w, h) { rect(c, 0, 0, w, h, '#0c0d10'); poly(c, [[0, h], [w * 0.4, 0], [w * 0.62, 0], [w * 0.22, h]], '#16181d'); },
        motto(c, w, h) { text(c, 'САПАЛЫ БІЛІМ', w / 2, h * 0.27, h * 0.42, '#c9a33c', w); text(c, 'САНАЛЫ ТӘРБИЕ', w / 2, h * 0.76, h * 0.42, '#c9a33c', w); },
        kiosk(c, w, h) { rect(c, 0, 0, w, h, '#15171b'); rect(c, 4, 20, w - 8, h * 0.52, '#2a2f38'); text(c, '08:30', w * 0.66, 11, 9, '#f4f4f4'); text(c, 'BIL', w / 2, 20 + h * 0.26, 16, '#6f86ad'); },
        // trophy case: six columns, six shelves with certificates, medals and cups
        trophies(c, w, h) {
            rect(c, 0, 0, w, h, '#ebe8e2');
            const cw = w / 6, ch = h / 6, cup = (x, y, s, color) => { poly(c, [[x - s * 0.3, y - s], [x + s * 0.3, y - s], [x + s * 0.1, y - s * 0.45], [x - s * 0.1, y - s * 0.45]], color); rect(c, x - s * 0.05, y - s * 0.5, s * 0.1, s * 0.4, color); rect(c, x - s * 0.2, y - s * 0.13, s * 0.4, s * 0.13, '#5b3a22'); line(c, [[x - s * 0.3, y - s * 0.9], [x - s * 0.44, y - s * 0.8], [x - s * 0.2, y - s * 0.6]], color, 1); line(c, [[x + s * 0.3, y - s * 0.9], [x + s * 0.44, y - s * 0.8], [x + s * 0.2, y - s * 0.6]], color, 1); };
            const paper = (x, y, a, b, frame) => { rect(c, x, y - b, a, b, frame); rect(c, x + 1.5, y - b + 1.5, a - 3, b - 3, '#f6f1e2'); for (let i = 0; i < 4; i++) rect(c, x + a * 0.22, y - b * 0.75 + i * b * 0.15, a * 0.56, 1, i ? '#b9b2a2' : '#a33c33'); };
            const frames = ['#3b2a1f', '#c9a227', '#27508f', '#1d1d22', '#a23a4b', '#5b4a7e'];
            for (let r = 0; r < 6; r++) for (let q = 0; q < 6; q++) {
                const x = q * cw, y = (r + 1) * ch - 2, n = q * 5 + r * 3;
                if (r === 5) for (let i = 0; i < 4; i++) cup(x + cw * (i + 0.5) / 4, y, 17 + (n + i * 5) % 9, (n + i) % 4 ? '#d2a534' : '#b9bdc2');
                else if (r === 1 && q === 2) { cup(x + cw * 0.45, y, 32, '#dcae35'); cup(x + cw * 0.82, y, 22, '#dcae35'); }
                else if (n % 3 === 0) { paper(x + 6, y, 26, 21, frames[n % 6]); paper(x + 36, y, 26, 21, frames[(n + 1) % 6]); }
                else if (n % 3 === 1) { paper(x + 15, y, 36, 26, frames[n % 6]); cup(x + cw - 10, y, 18, '#d2a534'); }
                else { paper(x + 8, y, 21, 27, frames[n % 6]); cup(x + cw * 0.62, y, 20, '#b9bdc2'); oval(c, x + cw * 0.85, y - 7, 5, 5, '#d8b13f'); }
            }
            for (let q = 0; q <= 6; q++) rect(c, Math.min(w - 2.4, q * cw - (q ? 1.2 : 0)), 0, 2.4, h, '#a8957f');
            for (let r = 1; r < 6; r++) rect(c, 0, r * ch - 1.2, w, 1.6, r === 3 ? '#a8957f' : '#a9c4c0');
            c.globalAlpha = 0.12; poly(c, [[w * 0.2, 0], [w * 0.34, 0], [w * 0.2, h], [w * 0.06, h]], '#ffffff'); c.globalAlpha = 1;
        },
        program(c, w, h) {
            text(c, 'БІРТҰТАС ТӘРБИЕ БАҒДАРЛАМАСЫ', w / 2, 13, 18, '#c8a86a', w - 20);
            const card = (x, y, a, b, color, head, lines) => {
                poly(c, [[x, y + b / 2], [x + 10, y], [x + a - 10, y], [x + a, y + b / 2], [x + a - 10, y + b], [x + 10, y + b]], '#f7f4ee'); poly(c, [[x + 3, y + b / 2], [x + 11, y + 2], [x + a - 11, y + 2], [x + a - 3, y + b / 2], [x + a - 11, y + b - 2], [x + 11, y + b - 2]], color);
                text(c, head, x + a / 2, y + 8, 7, '#b3262e', a - 24); lines.forEach((s, i) => text(c, s, x + a / 2, y + 16 + i * 5.4, 4.6, '#33363c', a - 22, '600'));
            };
            card(18, 34, 108, 30, '#a5d8ee', '«Еңбегі адал – жас өрен»', ['Әртүрлі мамандыққа қызығушылықты', 'арттыру, еңбекқорлықты дәріптеу']);
            card(10, 72, 116, 30, '#f0a0a0', '«Шабыт»', ['Шығармашылық әлеуетті ашу арқылы', 'құндылықтарды дәріптеу']);
            card(18, 110, 108, 30, '#a9dba4', '«Балалар кітапханасы»', ['Кітап оқуға және білім алуға', 'қызығушылықты қалыптастыру']);
            card(w - 126, 34, 100, 30, '#b2e2b4', '«Қамқор»', ['Әлеуметтік жобалар мен', 'қайырымдылық']);
            card(w - 118, 72, 104, 30, '#f2a9c0', '«SMART BALA»', ['Инновациялық жобалар', 'мен идеялар']);
            card(w - 126, 110, 100, 30, '#f1e9a6', '«Ұшқыр ой алаңы»', ['Пікірталас және', 'сын тұрғысынан ойлау']);
            const x = w / 2, y = 88, ring = ['#5d9c3f', '#5f5e8c', '#c43a3a', '#6b4a9c', '#2c9c9c', '#e39a2e'];
            oval(c, x, y, 58, 58, '#f7f4ee');
            ring.forEach((color, i) => { c.fillStyle = color; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 55, -Math.PI / 2 + i * Math.PI / 3, -Math.PI / 2 + (i + 1) * Math.PI / 3); c.fill(); });
            ['#e9e6a4', '#c9b7e6', '#a9dcd6'].forEach((color, i) => { c.fillStyle = color; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 41, -Math.PI / 2 + i * Math.PI * 2 / 3, -Math.PI / 2 + (i + 1) * Math.PI * 2 / 3); c.fill(); });
            [['ОЗЫҚ', 'ОЙЛЫ ҰЛТ', 26, -13], ['АДАЛ', 'АЗАМАТ', 0, 28], ['ӘДІЛЕТТІ', 'ҚАЗАҚСТАН', -25, -13]].forEach(([a, b, u, v]) => { text(c, a, x + u, y + v, 5, '#3a3a40', 28); text(c, b, x + u, y + v + 6, 5, '#3a3a40', 28); });
            oval(c, x, y, 17, 17, '#f7f4ee'); horn(c, x, y - 4, 10, '#1f3f66'); horn(c, x, y + 6, 7, '#1f3f66');
            ['ТӘУЕЛСІЗДІК ЖӘНЕ|ОТАНШЫЛДЫҚ', 'ӘДІЛДІК ЖӘНЕ|ЖАУАПКЕРШІЛІК', 'ЕҢБЕКҚОРЛЫҚ ЖӘНЕ|КӘСІБИ БІЛІКТІЛІК', 'БІРЛІК ЖӘНЕ|ЫНТЫМАҚ', 'ЗАҢ ЖӘНЕ|ТӘРТІП', 'ЖАСАМПАЗДЫҚ ЖӘНЕ|ЖАҢАШЫЛДЫҚ'].forEach((s, i) => {
                const a = (w - 8) / 6, u = 4 + i * a;
                pill(c, u + 2, 153, a - 4, 18, 7, '#1f86c2'); oval(c, u + 12, 162, 5.5, 5.5, '#e8f3fa');
                s.split('|').forEach((t, n) => text(c, t, u + a / 2 + 7, 158.5 + n * 7, 5, '#ffffff', a - 28));
            });
        },
        // the frames stay without portraits
        fame(c, w, h) {
            rect(c, 0, 0, w, h, '#5f48a0'); text(c, 'WALL OF FAME • ОЛИМПИАДА ҮЗДІКТЕРІ', w / 2, 14, 17, '#d2b04a', w - 14);
            for (let r = 0; r < 4; r++) rect(c, 0, 30 + r * 34, w, 8, '#b98a4d');
            [['#c9a227', 8], ['#8b8a80', 8], ['#2f3b57', 7]].forEach(([frame, n], r) => { for (let i = 0; i < n; i++) { const x = (w - 8 * 34) / 2 + i * 34 + 4, y = 34 + r * 34; rect(c, x, y, 26, 33, frame); rect(c, x + 1.8, y + 1.8, 22.4, 29.4, '#e6e1d6'); oval(c, x + 13, y + 14, 7, 7, ['#d8b13f', '#b9bdc2', '#b87a45'][r]); poly(c, [[x + 9, y + 19], [x + 17, y + 19], [x + 18, y + 28], [x + 13, y + 24], [x + 8, y + 28]], '#7d6bb0'); } });
        },
        ornament(c, w, h) { for (let i = 0; i < 6; i++) horn(c, w / 2, (i + 0.5) * h / 6, w * 0.55, '#d0a943'); },
        q1: quote('#b3262e', 'Жақсы болып көріну - мақсат емес,', 'ар аттамау - біз үшін басты мұра.'),
        q2: quote('#1f5f9c', 'Мүмкін емес деген сөзді мүлде', 'қолданба!'),
        q3: quote('#3a3f8c', 'Қателескен болсаң - бірден түзету', 'үшін әрекеттер жаса'),
        q4: quote('#b3262e', 'Алтын ұя мектебіңе хош келдің,', 'шәкіртім!!!'),
        q5: quote('#4b3a8c', 'Өзіңді сыйла! Өзгені сыйла!', 'Өз ісіңе жауапты бол!'),
        q6: quote('#2f7a5a', 'Ғұмыр бойы бақытты болғың келсе,', 'адал адам бол!'),
        canteen(c, w, h) { rect(c, 0, 0, w, h, '#ffe100'); ['ASHANA', '(MUĞALIMDER)', 'СТОЛОВАЯ', '(УЧИТЕЛЯ)'].forEach((s, i) => text(c, s, w / 2, h * (i + 0.6) / 4.2, h * 0.17, '#1c1c1c', w - 3)); },
        tiles(c, w, h) { rect(c, 0, 0, w, h, '#d8c8a4'); for (let x = 0; x <= w; x += 20) rect(c, x, 0, 0.5, h, '#bba981'); for (let y = 0; y <= h; y += 28) rect(c, 0, y, w, 0.5, '#bba981'); },
        // national instruments on the wall of the 2nd floor hall
        instruments(c, w, h) {
            text(c, 'Тәуелсіздік және Отаншылдық', 62, 9, 7, '#2f3b44', 100);
            c.strokeStyle = '#ecd79a'; c.lineWidth = 5; c.beginPath(); c.moveTo(30, h * 0.75); c.bezierCurveTo(w * 0.3, h * 1.15, w * 0.45, h * 0.1, w * 0.68, h * 0.62); c.bezierCurveTo(w * 0.8, h * 0.8, w * 0.85, h * 0.4, w - 25, h * 0.3); c.stroke();
            oval(c, 40, h * 0.5, 24, 24, '#f0bfd2'); line(c, [[22, h * 0.25], [48, h * 0.62]], '#5e2f22', 5); oval(c, 50, h * 0.66, 9, 12, '#8a4a30');
            oval(c, w * 0.48, h * 0.55, 22, 22, '#b9b0e6'); line(c, [[w * 0.51, h * 0.12], [w * 0.48, h * 0.55]], '#8a5a30', 3); oval(c, w * 0.478, h * 0.66, 10, 14, '#d99a72');
            poly(c, [[w * 0.62, h * 0.52], [w * 0.78, h * 0.6], [w * 0.75, h * 0.8], [w * 0.6, h * 0.66]], '#7a4a2c'); for (let i = 0; i < 6; i++) line(c, [[w * 0.62, h * (0.55 + i * 0.02)], [w * 0.765, h * (0.63 + i * 0.022)]], '#ead9b8', 0.6);
            oval(c, w - 26, h * 0.32, 17, 17, '#f2c5b4'); oval(c, w - 26, h * 0.36, 9, 9, '#8f3f2c'); oval(c, w * 0.32, h * 0.86, 12, 6, '#c98a7a');
            [['Қобыз', 62, 0.24], ['Домбыра', w * 0.37, 0.4], ['Жетіген', w * 0.68, 0.92], ['Даңғыра', w - 62, 0.14], ['Сазсырнай', w * 0.24, 0.68]].forEach(([s, x, y]) => text(c, s, x, h * y, 6.5, '#3c4650'));
        },
        // white net curtain under purple swags; it lets the window shine through
        purple(c, w, h) {
            c.globalAlpha = 0.72; folds(c, 0, 8, w, h - 8, '#f4f2ee', 'rgba(120,120,130,0.28)', 9); c.globalAlpha = 1;
            const n = 6, a = w / n;
            for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#c9b8e2' : '#8f68c8'; c.beginPath(); c.moveTo(i * a - 8, 0); c.quadraticCurveTo((i + 0.5) * a, h * 0.36, (i + 1) * a + 8, 0); c.fill(); }
            [[0, 1], [w, -1]].forEach(([x, k]) => poly(c, [[x, 0], [x + k * 34, 0], [x + k * 22, h * 0.36], [x + k * 14, h * 0.4], [x, h * 0.62]], '#8158bd'));
        },
        // assembly hall window: net curtain, burgundy drapes, gold swags
        drape(c, w, h) {
            c.globalAlpha = 0.6; folds(c, w * 0.16, 0, w * 0.68, h, '#f1efe9', 'rgba(120,120,125,0.3)', 11); c.globalAlpha = 1;
            [0, 1].forEach(k => {
                c.save(); if (k) { c.translate(w, 0); c.scale(-1, 1); }
                c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.42, 0); c.quadraticCurveTo(w * 0.36, h * 0.5, w * 0.08, h * 0.72); c.lineTo(w * 0.13, h); c.lineTo(0, h); c.closePath(); c.clip();
                folds(c, 0, 0, w * 0.45, h, '#8d1a30', 'rgba(30,0,8,0.4)', 14); rect(c, 0, h * 0.71, w * 0.14, 7, '#d0a943'); c.restore();
            });
            rect(c, 0, 0, w, h * 0.1, '#8d1a30');
            [0.3, 0.5, 0.7].forEach(x => { c.fillStyle = '#c69f45'; c.beginPath(); c.moveTo((x - 0.13) * w, 0); c.quadraticCurveTo(x * w, h * 0.42, (x + 0.13) * w, 0); c.fill(); });
            [0.12, 0.5, 0.88].forEach(x => horn(c, x * w, h * 0.11, h * 0.09, x === 0.5 ? '#8d1a30' : '#dcb95a'));
        },
        // curtains of the stage with an opening in the middle
        stage(c, w, h) {
            const a = w * 0.3, b = w * 0.66, y = h * 0.34;
            folds(c, 0, 0, w, h, '#7a2a40', 'rgba(15,0,6,0.5)', 16); c.clearRect(a, y, b - a, h - y);
            folds(c, a, y, b - a, h * 0.13, '#a08a4e', 'rgba(60,45,10,0.45)', 9); folds(c, a, y, 34, h - y, '#a08a4e', 'rgba(60,45,10,0.45)', 9); folds(c, b - 34, y, 34, h - y, '#a08a4e', 'rgba(60,45,10,0.45)', 9);
            for (let x = w * 0.14; x < w * 0.86; x += 48) horn(c, x, h * 0.16, 17, '#d8bd74');
            line(c, [[w * 0.05, h * 0.42], [w * 0.14, h * 0.27], [w * 0.86, h * 0.27], [w * 0.95, h * 0.42]], '#e2cd8d', 5);
            [0.05, 0.1, 0.9, 0.95].forEach(x => horn(c, x * w, h * 0.33, 15, '#d8bd74')); rect(c, 0, h - 6, a, 6, '#d8c793'); rect(c, b, h - 6, w - b, 6, '#d8c793');
        },
        bunting(c, w, h) { line(c, [[0, 2], [w, 2]], '#e8e8e8', 1); for (let x = 20; x < w - 10; x += 60) { poly(c, [[x, 2], [x + 22, 2], [x + 11, h]], '#23a5c8'); oval(c, x + 11, 11, 4, 4, '#ffd54a'); } },
        grille(c, w, h) { rect(c, 0, 0, w, h, '#4a2a22'); for (let y = 12; y < h - 8; y += 16) for (let x = 10; x < w - 8; x += 24) poly(c, [[x, y + 7], [x + 7, y - 4], [x + 14, y + 7]], '#24130f'); },
        hoop(c, w, h) { rect(c, 0, 0, w, h, '#f2f0ea'); rect(c, 3, 3, w - 6, h - 6, '#4a3230'); line(c, [[w * 0.36, h * 0.85], [w * 0.36, h * 0.46], [w * 0.64, h * 0.46], [w * 0.64, h * 0.85], [w * 0.36, h * 0.85]], '#f2f0ea', 3); },
        net(c, w, h) { for (let x = 0; x <= w; x += 12) line(c, [[x, 0], [x, h]], '#3a3a3a', 1); for (let y = 0; y <= h; y += 12) line(c, [[0, y], [w, y]], '#3a3a3a', 1); rect(c, 0, 0, w, 6, '#f4f4f0'); rect(c, 0, h - 4, w, 4, '#f4f4f0'); },
        // painted boards of the gym, long side east-west
        court(c, w, h) {
            rect(c, 0, 0, w, h, PINE); c.globalAlpha = 0.18; for (let y = 0; y < h; y += 11) rect(c, 0, y, w, 1, '#7a5d10'); c.globalAlpha = 1;
            const x0 = 90, x1 = w - 90, y0 = 90, y1 = h - 90, m = h / 2, W = '#f5f2e8', RED = '#a94b5f', BLUE = '#45598f';
            const ring = (x, r, a, b, color = W, l = 6) => { c.strokeStyle = color; c.lineWidth = l; c.beginPath(); c.arc(x, m, r, a, b); c.stroke(); };
            oval(c, w / 2, m, 170, 170, RED); ring(w / 2, 170, 0, 7); line(c, [[w / 2, y0], [w / 2, y1]], W, 6);
            [[x0, 1], [x1, -1]].forEach(([x, k]) => {
                c.fillStyle = BLUE; c.beginPath(); c.arc(x + k * 560, m, 170, 0, 7); c.fill(); ring(x + k * 560, 170, 0, 7);
                rect(c, k > 0 ? x : x - 560, m - 235, 560, 470, RED); c.strokeStyle = W; c.lineWidth = 6; c.strokeRect(k > 0 ? x : x - 560, m - 235, 560, 470);
                ring(x + k * 150, 440, k > 0 ? -Math.PI / 2 : Math.PI / 2, k > 0 ? Math.PI / 2 : Math.PI * 1.5); [-440, 440].forEach(v => line(c, [[x, m + v], [x + k * 150, m + v]], W, 6));
            });
            c.strokeStyle = W; c.lineWidth = 6; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
            c.strokeStyle = BLUE; c.lineWidth = 6; c.strokeRect(w / 2 - 900, m - 430, 1800, 860); [-300, 300].forEach(d => line(c, [[w / 2 + d, m - 430], [w / 2 + d, m + 430]], BLUE, 6));
        }
    };
})();
