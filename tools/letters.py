"""Outlines of the letters on the school's canopy for THREE.FontLoader: writes js/letters.js.

Run: python3 tools/letters.py   (needs fonttools and DejaVu Sans Bold, a free font close to the real sign)"""
import json
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont

TEXT = 'БІЛІМ-ИННОВАЦИЯ ЛИЦЕЙІ BILIM-INNOVATION HIGH SCHOOL'


class Pen(BasePen):
    def __init__(self, glyphs):
        super().__init__(glyphs)
        self.out = []

    def add(self, cmd, *pts):
        self.out.append(' '.join([cmd, *(str(round(v)) for p in pts for v in p)]))

    def _moveTo(self, p): self.add('m', p)
    def _lineTo(self, p): self.add('l', p)
    def _qCurveToOne(self, c, p): self.add('q', p, c)     # three.js wants the end point first


font = TTFont('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
cmap, glyphs, out = font.getBestCmap(), font.getGlyphSet(), {}
for ch in sorted(set(TEXT)):
    pen = Pen(glyphs)
    glyphs[cmap[ord(ch)]].draw(pen)
    out[ch] = {'ha': glyphs[cmap[ord(ch)]].width, 'o': ' '.join(pen.out)}
data = {'glyphs': out, 'resolution': font['head'].unitsPerEm, 'familyName': 'DejaVu Sans Bold', 'underlineThickness': 0,
        'boundingBox': {'yMin': font['head'].yMin, 'yMax': font['head'].yMax}}
with open('js/letters.js', 'w', encoding='utf-8') as fh:
    fh.write('// Letters of the canopy sign, made by tools/letters.py from DejaVu Sans Bold (free licence, dejavu-fonts.github.io)\n'
             'window.BIL_LETTERS = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
