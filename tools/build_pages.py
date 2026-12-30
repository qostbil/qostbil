#!/usr/bin/env python3
"""Builds the static HTML pages (shared header/footer). Edit content here, then run: python3 tools/build_pages.py
The Russian and English pages (ru/, en/) are the same pages with the texts from tools/translations.py."""
import os, html, re, hashlib, subprocess
from datetime import datetime, timedelta, timezone
from translations import TEXTS
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')

# The menu's two parts (user, Dec 30): lessons and olympiads in one, everything else in the other. The footer shows the same lists.
NAV = [('Лицей туралы', [('about.html', 'Біз кімбіз', 'school', 'Миссия, құндылықтар, тарих'), ('tour.html', '3D саяхат', 'rotate-3d', 'Лицей ішін аралау'),
                         ('life.html', 'Мектеп өмірі', 'volleyball', 'Үйірмелер, спорт, жатақхана'), ('teachers.html', 'Ұстаздар', 'presentation', 'Педагогтар ұжымы'),
                         ('gallery.html', 'Галерея', 'images', 'Лицей өмірінен суреттер'), ('contacts.html', 'Байланыс', 'map-pin', 'Мекенжай, телефон')]),
       ('Оқу үдерісі', [('study.html#day', 'Күн тәртібі', 'clock', 'Сабақ пен этюд уақыты'), ('study.html#olympiad', 'Олимпиадалар', 'trophy', 'Дайындық және қатысу'),
                        ('achievements.html', 'Жетістіктер', 'star', 'Медальдар мен марапаттар')])]
def links(items): return ''.join(f'<li><a href="{h}">{t}</a></li>' for h, t, *_ in items)

PHONE = '+7 706 600 45 46'
PHONE_HREF = 'tel:+77066004546'
PHONE_CITY = '+7 7142 55 04 11'
ADDRESS = 'Қостанай қ., Қобыланды батыр даңғылы, 31'
GIS = 'https://2gis.kz/kostanaj/firm/70000001035018317'
INSTA = 'https://www.instagram.com/bil.qostanay/'

EXAM_SITE = 'https://bilemtihan.kz'
ADMISSION = {'year': '2027–2028', 'open': '02.11.2026', 'close': '02.04.2027', 'exam': '02.05.2027', 'result': '10.05.2027'}  # change once a year

def icon(name):
    # Lucide icons (ISC licence, tools/icons/LICENSE), inlined so they take the text colour
    with open(os.path.join(OUT, 'tools', 'icons', name + '.svg'), encoding='utf8') as f:
        svg = re.sub(r'<!--.*?-->|\sclass="[^"]*"', '', f.read(), flags=re.S)
    return re.sub(r'\s+', ' ', svg).strip().replace('> <', '><').replace('<svg', '<svg class="i" aria-hidden="true"', 1)

def head(title, desc, extra=''):
    return f'''<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{desc}">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{desc}">
  <meta property="og:image" content="images/gallery/school.jpg">
  <meta name="theme-color" content="#1b1e25">
  <link rel="icon" type="image/png" href="images/favicon.png">
  <link rel="stylesheet" href="css/style.css">{extra}
</head>
<body>
<a class="skip-link" href="#main">Мазмұнға өту</a>
<header class="site-header">
  <div class="container">
    <a class="brand" href="index.html">
      <img src="images/logo.png" alt="" width="38" height="35">
      <span class="brand-name">Қостанай<br>Білім-Инновация лицейі</span>
    </a>
    <!--lang-->
    <button class="nav-toggle" aria-label="Мәзір" aria-expanded="false" aria-controls="nav"><span></span><span></span><span></span></button>
    <ul class="nav" id="nav">
      <li><a href="index.html">Басты бет</a></li>
''' + ''.join(f'''      <li class="nav-part"><button type="button" class="nav-tab" aria-expanded="false">{t}{icon("chevron-down")}</button><b class="nav-title">{t}</b><ul>{''.join(f'<li><a href="{h}">{icon(i)}<span>{name}<small>{d}</small></span></a></li>' for h, name, i, d in items)}</ul></li>\n''' for t, items in NAV) + '''      <li class="nav-wide"><a href="contacts.html">Байланыс</a></li>
      <li><a class="nav-cta" href="admission.html">Қабылдау</a></li>
    </ul>
  </div>
</header>
'''

FOOT = f'''
<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div>
        <a class="brand" href="index.html">
          <span class="brand-badge"><img src="images/logo.png" alt=""></span>
          <span class="brand-name">Қостанай<br>Білім-Инновация лицейі</span>
        </a>
        <p>Ортақ жарқын болашақ үшін сапалы білім және саналы тәрбие.</p>
      </div>
{''.join(f'<div><h4>{t}</h4><ul>{links(items)}</ul></div>' for t, items in NAV)}
      <div>
        <h4>Байланыс</h4>
        <ul>
          <li><a href="{GIS}" target="_blank" rel="noopener">{ADDRESS}</a></li>
          <li><a href="{PHONE_HREF}">{PHONE}</a></li>
          <li>Дс–Жм: 09:00–18:00</li>
        </ul>
      </div>
      <div>
        <h4>Әлеуметтік желі</h4>
        <ul>
          <li><a href="{INSTA}" target="_blank" rel="noopener">Instagram · @bil.qostanay</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom"><span>© <span data-year>2026</span> Қостанай Білім-Инновация лицейі</span><span>«Білім-Инновация» ХҚҚ</span><span>Аудан картасы: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a></span></div>
  </div>
</footer>
<script src="js/main.js"></script>
'''

def page_hero(title, text, crumb, img='school', extra=''):
    return f'''<section class="page-hero hero-{img}">
  <div class="container">
    <div class="crumbs"><a href="index.html">Басты бет</a> › {crumb}</div>
    <h1>{title}</h1>
    <p>{text}</p>{extra}
  </div>
</section>
'''

TOUR_BTN = f'''
    <a class="btn btn-primary" href="tour.html">{icon("rotate-3d")} 3D саяхатты бастау</a>'''

REGISTER = f'''<a class="btn btn-primary" href="{EXAM_SITE}" target="_blank" rel="noopener">Емтиханға тіркелу {icon("arrow-right")}</a>'''
DATES = f'''<dl class="dates glass">
      <div><dt>Тіркелу</dt><dd>{ADMISSION["open"]} – {ADMISSION["close"]}</dd></div>
      <div><dt>Емтихан күні</dt><dd>{ADMISSION["exam"]}</dd></div>
      <div><dt>Нәтижесі</dt><dd>{ADMISSION["result"]}</dd></div>
      <div>{REGISTER}</div>
    </dl>'''

CTA = f'''<section class="section">
  <div class="container">
    <div class="cta">
      <div><h2>Біздің отбасымызға қосылғыңыз келе ме?</h2><p>Түсу емтиханы, құжаттар және мерзімдер туралы толық ақпарат.</p></div>
      <a class="btn btn-primary" href="admission.html">Қабылдау туралы {icon("arrow-right")}</a>
    </div>
  </div>
</section>
'''

def bust(page):
    # ?v=<file hash> on our own js/css so browsers fetch new versions after each deploy
    def ver(m):
        with open(os.path.join(OUT, m.group(2)), 'rb') as f:
            return m.group(1) + m.group(2) + '?v=' + hashlib.md5(f.read()).hexdigest()[:8] + '"'
    return re.sub(r'((?:src|href)=")((?:js|css)/[\w.-]+\.(?:js|css))"', ver, page)

EMOJI = re.compile('[\u2190-\u21ff\u25a0-\u2763\u2765-\u2bff\U0001f000-\U0001faff]')  # all but the heart of the «I ❤ BIL» sign

# ---------------------------------------------------------------- languages
LANGS = {'kk': ('Қаз', 'Қазақша'), 'ru': ('Рус', 'Русский'), 'en': ('Eng', 'English')}
FOLDER = {'kk': '', 'ru': 'ru', 'en': 'en'}
CYRILLIC = re.compile('[\u0400-\u04ff]')
SCHOOL = 'Қостанай Білім-Инновация лицейі'
missing = {}

def lang_menu(name, lang):
    up = '../' if FOLDER[lang] else ''
    label = {'kk': 'Тіл', 'ru': 'Язык', 'en': 'Language'}[lang]
    return f'<details class="lang"><summary aria-label="{label}: {LANGS[lang][1]}">{icon("globe")}<span>{LANGS[lang][0]}</span></summary><ul class="glass">' + ''.join(
        f'<li><a href="{up}{FOLDER[k] + "/" if FOLDER[k] else ""}{name}" lang="{k}" hreflang="{k}"{" aria-current=true" if k == lang else ""}>{t}</a></li>' for k, (_, t) in LANGS.items()) + '</ul></details>'

def translate(page, lang):
    if lang == 'kk': return page
    def tr(s):
        if not CYRILLIC.search(s): return s
        if s in TEXTS: return TEXTS[s][lang == 'en']
        if s.startswith('› '): return '› ' + tr(s[2:])
        if s.endswith(' — ' + SCHOOL): return tr(s[:-len(' — ' + SCHOOL)]) + ' — ' + tr(SCHOOL)
        if s.startswith('Үлкейту: '): return tr('Үлкейту') + ': ' + tr(s[9:])
        missing[s] = 1
        return s
    def text(s):                       # keeps the spaces around, but none before a comma or a full stop
        core = s.strip()
        if not core: return s
        new = tr(core)
        return ('' if new[:1] in tuple('.,') else s[:len(s) - len(s.lstrip())]) + new + s[len(s.rstrip()):]
    def tag(s):
        s = re.sub(r'\b(alt|title|aria-label|placeholder|content)="([^"]*)"', lambda m: f'{m[1]}="{tr(m[2])}"', s)
        return re.sub(r'\b(src|href|content)="((?:css|js|images|vendor)/)', r'\1="../\2', s)
    parts = re.split(r'(<script\b.*?</script>|<[^>]+>)', page, flags=re.S)
    return ''.join(tag(p) if i % 2 else text(p) for i, p in enumerate(parts)).replace('<html lang="kk">', f'<html lang="{lang}">')

def write(name, body, title, desc, extra_head='', scripts='', app=False):     # app = full screen, without the site's header and footer
    assert not EMOJI.search(body), f'{name}: use icon() instead of ' + EMOJI.search(body).group()
    top = head(title, desc, extra_head)
    if app: top = top[:top.index('<a class="skip-link"')].replace('<body>', f'<body class="{"app" if app is True else app}">')
    page = bust(top + '<main id="main">\n' + body + '</main>\n' + ('' if app else FOOT) + scripts + '</body>\n</html>\n')
    for lang in LANGS:
        os.makedirs(os.path.join(OUT, FOLDER[lang]), exist_ok=True)
        with open(os.path.join(OUT, FOLDER[lang], name), 'w', encoding='utf8') as f:
            text = translate(page, lang).replace('<!--lang-->', lang_menu(name, lang))
            # the name of the school in a headline is not cut at its hyphen
            f.write(re.sub(r'(<h1>[^<]*?)(«?\w+[-–]\w+»?)', r'\1<span style="white-space:nowrap">\2</span>', text))

# ---------------------------------------------------------------- data
STAFF = {     # newest school year first; photos are in images/teachers/<year> (4:5) and its folder small (square face)
    '2026–2027': ([
        ('Sadyrbayev_Darkhan', 'Садырбаев Дархан', 'Директор'),
        ('Beksultanova_Raushan', 'Бексултанова Раушан', 'Директордың оқу ісі жөніндегі орынбасары'),
        ('Sarsenbekov_Abzal', 'Сәрсенбеков Абзал', 'Директордың бейіндік оқыту жөніндегі орынбасары'),
        ('Gulsaya_Ermaganbetova', 'Ермаганбетова Гулсая', 'Директордың тәрбие ісі жөніндегі орынбасары'),
        ('Kabdushev_Erdaulet', 'Кабдушев Ердаулет', 'Директордың тәрбие ісі жөніндегі орынбасары'),
        ('Kapashev_Medet', 'Капашев Медет', 'Директордың ақпарат ісі жөніндегі орынбасары'),
        ('Jumat_Nursultan', 'Жұмат Нұрсұлтан', 'Жатақхана меңгерушісі'),
        ('Seken_Erdana', 'Секен Ердана', 'Қоғамдық істер жауаптысы, математика мұғалімі'),
    ], [     # (photo, name, second role if there is one)
        ('Математика', [('Musabayeva_Jamilya', 'Мусабаева Жамиля'), ('Sovet_Nurlykhan', 'Совет Нурлыхан')]),
        ('Физика', [('Mambetov_Olzhas', 'Мамбетов Олжас'), ('Kadyr_Ibrahim', 'Қадыр Ибрахим', 'college counselor')]),
        ('Химия', [('Abuova_Dana', 'Абуова Дана'), ('Ibragimov_Ali', 'Ибрагимов Али')]),
        ('Биология', [('Sanzybayev_Zhandos', 'Сансызбаев Жандос')]),
        ('Информатика', [('Abdikarim_Bagdaulet', 'Әбдікәрім Бағдәулет')]),
        ('Қазақ тілі', [('Korganbekova_Kyzylgul', 'Қорғанбекова Қызылгүл'), ('Uspanova_Juldyz', 'Успанова Жұлдыз'), ('Alim_Ryskul', 'Әлім Рыскүл')]),
        ('Ағылшын тілі', [('Adilbayeva_Dina', 'Адильбаева Дина'), ('Ibraeva_Aizhan', 'Ибраева Айжан'), ('Saken_Jasulan', 'Сәкен Жасұлан')]),
        ('Орыс тілі', [('Sarmanova_Sairan', 'Сарманова Сайран'), ('Muratova_Zulfiya', 'Муратова Зульфия')]),
        ('Түрік тілі', [('Dilik_Mustafa', 'Дилик Мустафа'), ('Ergalieva_Aigul', 'Ергалиева Айгул')]),
        ('География', [('Mirzabayev_Ramazan', 'Мирзабаев Рамазан', 'SMM')]),
        ('Тарих', [('Bekturganov_Kuanysh', 'Бектұрғанов Қуаныш'), ('Sartayev_Rauan', 'Сартаев Рауан')]),
        ('Дене шынықтыру', [('Maratuly_Kairat', 'Маратұлы Қайрат'), ('Ashabayev_Maral', 'Ашабаев Марал')]),
        ('Психологиялық қолдау', [('Egen_Abdulgani', 'Еген Абдулғани')]),
    ]),
    '2025–2026': ([
        ('Sadyrbayev_Darkhan', 'Садырбаев Дархан', 'Директор'),
        ('Beksultanova_Raushan', 'Бексұлтанова Раушан', 'Директордың оқу ісі жөніндегі орынбасары'),
        ('Ergashbayev_Zhasur', 'Ергашбаев Жасур', 'Директордың білім беру жөніндегі орынбасары'),
        ('Eserkepov_Erlan', 'Есеркепов Ерлан', 'Бейіндік оқыту жөніндегі орынбасар'),
        ('Gulsaya_Ermaganbetova', 'Ермағанбетова Гүлсая', 'Директордың білім беру жөніндегі орынбасары'),
        ('Kapashev_Medet', 'Капашев Медет', 'Ақпарат мәселелері жөніндегі орынбасар'),
        ('Musilim_Erasyl', 'Мүсілім Ерасыл', 'Қоғаммен байланыс жөніндегі орынбасар'),
        ('Jumat_Nursultan', 'Жұмат Нұрсұлтан', 'Жатақхана директоры'),
    ], [     # (photo, name, second role if there is one)
        ('Математика', [('Azizuly_Amangeldi', 'Әзизұлы Амангелді'), ('Dildahan_Togzhan', 'Ділдахан Тоғжан'), ('Musabayeva_Jamilya', 'Мусабаева Жамиля'), ('Tursunov_Shukhrat', 'Турсунов Шухрат')]),
        ('Физика', [('Kadyr_Ibrahim', 'Қадыр Ибрахим')]),
        ('Химия', [('Satilkhanov_Shakrubek', 'Сатилханов Шахрухбек')]),
        ('Биология', [('Muratbek_Nursat', 'Мұратбек Нұрсат'), ('Sanzybayev_Zhandos', 'Сансызбаев Жандос')]),
        ('География', [('Daurenbekova_Jamilya', 'Дәуренбекова Жамиля')]),
        ('Тарих', [('Bekturganov_Kuanysh', 'Бектұрғанов Қуаныш'), ('Sartayev_Rauan', 'Сартаев Рауан')]),
        ('Қазақ тілі', [('Alim_Ryskul', 'Әлім Рыскүл'), ('Uspanova_Juldyz', 'Успанова Жұлдыз')]),
        ('Орыс тілі', [('Muratova_Zulfiya', 'Муратова Зульфия'), ('Sarmanova_Sairan', 'Сарманова Сайран')]),
        ('Ағылшын тілі', [('Adilbayeva_Dina', 'Әділбаева Дина'), ('Kurmasheva_Daria', 'Курмашева Дария'), ('Saken_Jasulan', 'Сәкен Жасұлан')]),
        ('Түрік тілі', [('Dilik_Mustafa', 'Дилик Мустафа'), ('Nurmuratova_Aruzhan', 'Нұрмұратова Аружан')]),
        ('Информатика', [('Akhmetov_Nuraly', 'Ахметов Нұралы'), ('Yahya_Nursultan', 'Яхья Нұрсұлтан')]),
        ('Дене шынықтыру', [('Ashabayev_Maral', 'Ашабаев Марал'), ('Maratuly_Kairat', 'Маратұлы Қайрат')]),
        ('Технология', [('Nurlan_Edresuly', 'Нұрлан Едресұлы')]),
        ('Психологиялық қолдау', [('Akishova_Aktoty', 'Акишова Ақтоты')]),
    ]),
}
SCIENCES = ('Математика', 'Физика', 'Химия', 'Биология', 'Информатика', 'Технология')     # all other subjects: humanities, as in the lyceum's posts

def photo_dir(year): return 'images/teachers/' + year.replace('–', '-')

def person(img, name, role):
    return f'''      <article class="person"><img src="{photo_dir(next(iter(STAFF)))}/{img}.jpg" alt="{name}" loading="lazy" width="480" height="600"><div><b>{name}</b><span>{role}</span></div></article>
'''

def staff_year(year):
    leaders, teachers = STAFF[year]
    people = [('adm', img, name, role) for img, name, role in leaders]
    for sciences in (True, False):
        for subject, staff in teachers:
            if (subject in SCIENCES) == sciences:
                role = 'Психолог' if subject == 'Психологиялық қолдау' else subject
                people += [('nat' if sciences else 'hum', img, name, ', '.join([role, *extra])) for img, name, *extra in staff]
    return f'''  <div class="staff-year" data-year-panel="{year}">
    <h2>{year} оқу жылы</h2>
    <div class="deck" hidden>
      <div class="deck-stage">
''' + ''.join(f'''        <figure class="{group}"><img src="{photo_dir(year)}/{img}.jpg" alt="" loading="lazy" draggable="false" width="800" height="1000"><figcaption><b>{name}</b><span>{role}</span></figcaption></figure>
''' for group, img, name, role in people) + f'''      </div>
      <p class="deck-count" aria-live="polite"></p>
      <div class="deck-nav"><button type="button" data-step="-1" aria-label="Алдыңғы ұстаз">{icon("chevron-left")}</button><div class="deck-marks" aria-hidden="true"></div><button type="button" data-step="1" aria-label="Келесі ұстаз">{icon("chevron-right")}</button></div>
    </div>
    <ul class="roster container">
''' + ''.join(f'''      <li class="{group}"><button type="button"><img src="{photo_dir(year)}/small/{img}.jpg" alt="" loading="lazy" width="112" height="112"><span><b>{name}</b>{role}</span></button></li>
''' for group, img, name, role in people) + '''    </ul>
  </div>
'''

GALLERY = [
    ('school.jpg', 'Лицейдің басты кіреберісі'),
    ('olympiad-winners.jpg', 'Олимпиада жүлдегерлері мен олардың ұстаздары'),
    ('medals.jpg', 'Оқушыларымыздың медальдары'),
    ('football.jpg', 'Лицей футбол командасы — жарыс жеңімпаздары'),
    ('i-love-bil.jpg', '«I ❤ BIL» белгісі — лицейдің сүйікті суретке түсетін жері'),
    ('teachers-day.jpg', 'Мұғалімдер күні'),
    ('staff.jpg', 'Лицей басшылығы'),
]

# ---------------------------------------------------------------- index
SEASONS = [('winter', 'snowflake', 'Қыс'), ('spring', 'sprout', 'Көктем'), ('summer', 'sun', 'Жаз'), ('autumn', 'leaf', 'Күз')]

VIEW_ICONS = {'overview': 'map', 'entrance': 'log-in', 'sign': 'heart', 'school': 'school', 'block2': 'building', 'dormitory': 'bed-double', 'park': 'trees', 'football': 'goal',
              'courts': 'volleyball', 'workout': 'dumbbell', 'gate': 'shield-check', 'avenue': 'road', 'back': 'warehouse', 'top': 'drone', 'district': 'building-2'}
with open(os.path.join(OUT, 'js', 'campus.js'), encoding='utf8') as f:
    assert re.findall(r"\{ id: '(\w+)', name: .*? pos: ", f.read()) == list(VIEW_ICONS), 'VIEW_ICONS and VIEWS in js/campus.js differ'

# The day the 3D model last changed, Qostanay time: today while its files have uncommitted changes, else their last commit
MODEL_FILES = [f'js/{n}.js' for n in ['campus', 'dormitory', 'floors', 'letters', 'surfaces', 'trees', 'vehicles']] + ['images/ground-road.png', 'images/ground-walk.png']
def model_date():
    git = lambda *a: subprocess.run(['git', *a, '--', *MODEL_FILES], cwd=OUT, check=True, capture_output=True, text=True).stdout.strip()
    stamp = datetime.now().timestamp() if git('status', '--porcelain') else int(git('log', '-1', '--format=%ct'))
    return datetime.fromtimestamp(stamp, timezone(timedelta(hours=5)))
MODEL_DATE = model_date()

# The picture while the 3D loads: the season and day or night in Qostanay now (UTC+5), drawn by tools/start_shots.js.
# In the page itself, so that it does not wait for the scripts; tools/test_start.js compares it with js/campus.js.
START = '''  <div class="campus-start"><img alt="" onload="this.classList.add('is-shown')"><i></i><b></b><script>
    (function (box) {
      var t = new Date(Date.now() + 5 * 36e5), m = t.getUTCMonth() + 1, d = t.getUTCDate(), h = t.getUTCHours() + t.getUTCMinutes() / 60;
      var season = m === 12 || m < 3 || (m === 3 && d < 25) || (m === 11 && d > 10) ? 'winter' : m < 6 ? 'spring' : m < 9 ? 'summer' : 'autumn';
      var tilt = -0.409 * Math.cos(2 * Math.PI / 365 * ((m - 1) * 30.4 + d + 10));      // of the sun
      var half = Math.acos(-1.3376 * Math.tan(tilt)) * 12 / Math.PI;                    // half the day, hours; tan of latitude 53.22
      var name = season + (Math.abs(h - 12.76) < half ? '-day' : '-night') + (innerWidth / innerHeight < 0.75 ? '-tall' : '-wide');
      if (season === 'winter') box.classList.add('is-winter');
      box.firstChild.src = (document.documentElement.lang === 'kk' ? '' : '../') + 'images/start/' + name + '.webp';
    })(document.currentScript.parentNode);
  </script></div>
'''

index_body = f'''<section class="campus" aria-label="Лицейдің 3D моделі">
  <div id="campus-canvas"></div>
{START}  <div class="campus-tip" id="campus-tip" hidden></div>

  <div class="sheet glass" id="view-list">
    <div class="sheet-row"><h2>Көріністер</h2><button type="button" class="sheet-close" data-sheet-close aria-label="Жабу">{icon("x")}</button></div>
    <div class="view-grid"></div>
  </div>

  <div class="sheet glass" id="tools-list">
    <button type="button" id="btn-rooms" aria-pressed="false">{icon("door-open")}Кабинеттер</button>
    <a href="walk.html">{icon("footprints")}<span>Ішінде жүру<small>3D жобаны жақсартуға үлес қосыңыз</small></span></a>
    <button type="button" data-sheet="campus-panel" aria-expanded="false" aria-controls="campus-panel">{icon("cloud-sun")}Мезгіл мен уақыт</button>
    <button type="button" id="btn-download">{icon("download")}<span>3D нұсқаны жүктеп алу<small>Жаңартылған күні: <time datetime="{MODEL_DATE:%Y-%m-%d}">{MODEL_DATE:%d.%m.%Y}</time></small><small role="status"></small></span></button>
  </div>

  <div class="sheet glass" id="campus-panel">
    <div class="sheet-row">
      <output id="time-label" for="time-slider">12:00</output>
      <button type="button" class="pill" id="btn-daynight"><span data-when="day">{icon("moon")}Түн</span><span data-when="night" hidden>{icon("sun")}Күндіз</span></button>
      <button type="button" class="sheet-close" data-sheet-close aria-label="Жабу">{icon("x")}</button>
    </div>
    <div class="sheet-row">{icon("sunrise")}<input type="range" id="time-slider" aria-label="Тәулік уақыты" min="0" max="23.99" step="0.25" value="12">{icon("moon")}</div>
    <h2>Жыл мезгілі</h2>
    <div class="tiles">
      <button type="button" class="tile" data-season="">{icon("locate-fixed")}Нақты</button>
''' + ''.join(f'      <button type="button" class="tile" data-season="{k}">{icon(i)}{t}</button>\n' for k, i, t in SEASONS) + f'''      <button type="button" class="tile" id="btn-rain" aria-pressed="false">{icon("cloud-rain")}Жаңбыр</button>
    </div>
    <button type="button" class="panel-live" id="env-live" hidden>{icon("rotate-ccw")}Нақты уақытқа қайту</button>
  </div>

  <div class="floor-switch glass" id="floor-switch" role="group" aria-label="Қабат" hidden>
    <span>Қабат</span>
''' + ''.join(f'    <button type="button" data-floor="{n}">{n}</button>\n' for n in range(1, 6)) + f'''    <button type="button" class="site" data-site="dormitory">{icon("bed-double")}Жатақхана</button>
    <button type="button" class="site" data-site="school" hidden>{icon("school")}Мектеп</button>
    <button type="button" data-floor="0" aria-label="Кабинеттерді жабу">{icon("x")}</button>
  </div>

  <div class="view-switch glass" role="group" aria-label="Көрініс">
    <button type="button" data-view-step="-1" aria-label="Алдыңғы көрініс">{icon("chevron-left")}</button>
    <button type="button" class="view-open" data-sheet="view-list" aria-expanded="false" aria-controls="view-list" title="Жалпы көрініс">''' + ''.join(f'<span data-view-icon="{v}"{"" if v == "overview" else " hidden"}>{icon(i)}</span>' for v, i in VIEW_ICONS.items()) + f'''<span id="view-name" class="sr-only" aria-live="polite">Жалпы көрініс</span></button>
    <button type="button" data-view-step="1" aria-label="Келесі көрініс">{icon("chevron-right")}</button>
  </div>
  <button type="button" class="tools-open glass" data-sheet="tools-list" aria-expanded="false" aria-controls="tools-list" aria-label="Кабинеттер, ішінде жүру, мезгіл мен уақыт, 3D нұсқаны жүктеу">{icon("menu")}</button>

  <div class="campus-info glass" id="campus-info" hidden>
    <button class="close" data-info-close aria-label="Жабу">{icon("x")}</button>
    <img data-info-img alt="" hidden>
    <div class="body">
      <h3 data-info-title></h3>
      <p data-info-text></p>
      <a data-info-link href="#">Толығырақ {icon("arrow-right")}</a>
    </div>
  </div>

  <div class="campus-intro">
    <h1>Қостанай Білім-Инновация лицейі</h1>
    <p>Дарынды ер балаларға арналған <span style="white-space:nowrap">лицей-интернат</span><span class="wide-only">: сапалы білім, төрт тілде оқыту, олимпиадалық дәстүр және жайлы жатақхана</span>.</p>
    <p class="no-webgl-msg">Сіздің браузеріңіз 3D көріністі қолдамайды — суретте лицейдің басты кіреберісі.</p>
    <div class="actions">
      <a class="btn btn-primary" href="admission.html">Қабылдау туралы {icon("arrow-right")}</a>
      <a class="btn btn-light" href="life.html">Мектеп өмірі</a>
    </div>
  </div>
  <div class="campus-hint">Тышқанмен айналдырыңыз · ғимаратты басып, ол туралы біліңіз</div>
</section>

<section class="section-dark home-dates">
  <div class="container"><h2>{ADMISSION["year"]} оқу жылына қабылдау</h2>{DATES}</div>
</section>

<section class="section-dark" style="padding:40px 0">
  <div class="container stats">
    <div class="stat"><b>30+</b><span>жыл — «Білім-Инновация» желісі</span></div>
    <div class="stat"><b>1000+</b><span>түлек</span></div>
    <div class="stat"><b>99%</b><span>түлек ЖОО-ға түседі</span></div>
    <div class="stat"><b>30+</b><span>педагог</span></div>
  </div>
</section>

<section class="section">
  <div class="container split">
    <img src="images/gallery/i-love-bil.jpg" alt="«I love BIL» белгісі лицей аумағында" loading="lazy">
    <div>
      <h2>Біз кімбіз</h2>
      <p>Қостанай Білім-Инновация лицейі — «Білім-Инновация» халықаралық қоғамдық қорының мамандандырылған мектептер желісінің бөлігі. Біз әр оқушы өз әлеуетін аша алатын орта құрамыз.</p>
      <p>Миссиямыз — сапалы білім, көптілділік, олимпиадалық қозғалыс және құндылыққа негізделген тәрбие арқылы жан-жақты дамыған тұлға қалыптастыру.</p>
      <a class="btn btn-ghost" href="about.html">Толығырақ</a>
    </div>
  </div>
</section>

<section class="section section-soft">
  <div class="container">
    <div class="section-head"><h2>Сабақтан тыс та қызық</h2><p class="lead">Олимпиадалар, спорт, үйірмелер және бір үлкен отбасы сияқты жатақхана.</p></div>
    <div class="grid grid-3">
      <a class="card card-img" href="achievements.html"><img src="images/gallery/medals.jpg" alt="Олимпиада медальдары" loading="lazy"><div class="card-body"><h3>Олимпиадалар</h3><p>Оқушыларымыз жыл сайын облыстық, республикалық және халықаралық олимпиадаларда жүлделі орындар алады.</p></div></a>
      <a class="card card-img" href="life.html#sport"><img src="images/gallery/football.jpg" alt="Лицей футбол командасы" loading="lazy"><div class="card-body"><h3>Спорт</h3><p>Футбол, баскетбол, волейбол алаңдары және лицей құрамасы.</p></div></a>
      <a class="card card-img" href="life.html#dorm"><img src="images/gallery/teachers-day.jpg" alt="Лицей оқушылары мен ұстаздары" loading="lazy"><div class="card-body"><h3>Жатақхана және қолдау</h3><p>Әр оқушыға жатақхана, тәулігіне алты рет тамақ, психолог пен тәлімгер.</p></div></a>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head"><h2>Лицей басшылығы</h2></div>
    <div class="people">
''' + ''.join(person(*p) for p in next(iter(STAFF.values()))[0][:4]) + '''    </div>
    <p style="margin-top:24px"><a class="btn btn-ghost" href="teachers.html">Барлық ұстаздар</a></p>
  </div>
</section>
''' + CTA

write('index.html', index_body,
      'Қостанай Білім-Инновация лицейі',
      'Қостанай Білім-Инновация лицейі: лицейдің 3D моделі, мектеп өмірі, ұстаздар және түсу туралы ақпарат.',
      scripts='<script src="js/device.js"></script>\n<script src="vendor/three.min.js"></script>\n<script src="vendor/OrbitControls.js"></script>\n<script src="js/floors.js"></script>\n<script src="js/room-names.js"></script>\n<script src="js/dormitory.js"></script>\n<script src="js/neighbours.js"></script>\n<script src="js/student.js"></script>\n<script src="js/surfaces.js"></script>\n<script src="js/trees.js"></script>\n<script src="js/interior.js"></script>\n<script src="js/vehicles.js"></script>\n<script src="js/drone.js"></script>\n<script src="js/walk-look.js"></script>\n<script src="js/room-art.js"></script>\n<script src="js/room-looks.js"></script>\n<script src="js/letters.js"></script>\n<script src="js/i18n.js"></script>\n<script src="js/campus.js"></script>\n<script>BILCampus.init(document.getElementById("campus-canvas"));</script>\n')


# ---------------------------------------------------------------- walk-through
def dialog(id, title, body):
    return f'''  <dialog class="walk-dialog glass" id="{id}" aria-labelledby="{id}-h">
    <header><h2 id="{id}-h">{title}</h2><button type="button" data-close aria-label="Жабу">{icon("x")}</button></header>
{body}
  </dialog>
'''

walk_body = f'''<section class="campus walk" aria-label="Мектепте жүру">
  <div id="campus-canvas"></div>
{START}  <div class="walk-bar">
    <a class="glass" href="index.html" aria-label="Басты бетке оралу">{icon("chevron-left")}<span>Басты бет</span></a>
    <h1 class="glass" id="walk-where" aria-live="polite">Басты кіреберіс</h1>
    <!--lang-->
  </div>
  <p class="walk-help glass">Жүру: W A S D немесе көрсеткілер, жүгіру: Shift. Айналып қарау: көріністі тінтуірмен сүйреңіз. Мектеп пен жатақханаға басты есіктен кіресіз, қалаға басты қақпаның ашық есігінен шығасыз.</p>
  <div class="walk-hint glass" id="walk-hint" role="note" hidden>
    <p><b>3D жобаны дамытуға үлес қосыңыз.</b> <span>Өзгерткіңіз келетін жерге барып, «Фото қосу» батырмасын басыңыз да, сол жердің өз фотоңызды жүктеңіз. Аккаунт керек емес, аты-жөніңізді жазсаңыз болды.</span></p>
    <button type="button" id="hint-close" aria-label="Жабу">{icon("x")}</button>
  </div>
  <div class="walk-pad" aria-label="Жүру батырмалары">
    <button type="button" class="glass" data-walk="f" aria-label="Алға">{icon("chevron-up")}</button>
    <button type="button" class="glass" data-walk="l" aria-label="Солға">{icon("chevron-left")}</button>
    <button type="button" class="glass" data-walk="b" aria-label="Артқа">{icon("chevron-down")}</button>
    <button type="button" class="glass" data-walk="r" aria-label="Оңға">{icon("chevron-right")}</button>
  </div>
  <div class="campus-dock walk-dock glass" role="group" aria-label="Жүру мәзірі">
    <button type="button" id="btn-places">{icon("map")}Орындар</button>
    <button type="button" id="btn-add">{icon("camera")}Фото қосу</button>
    <button type="button" id="btn-photos">{icon("images")}Фотолар</button>
  </div>
  <div class="look-bar glass" id="look-bar" role="status" hidden>
    <p id="look-note"></p>
    <button type="button" class="btn btn-primary" id="look-yes">Сайтқа қою</button>
    <button type="button" class="btn btn-light" id="look-no">Алып тастау</button>
    <button type="button" class="btn btn-light" id="look-ok" hidden>Жақсы</button>
  </div>
''' + dialog('dlg-places', 'Қайда барамыз?', '''    <input type="search" id="place-search" placeholder="Кабинет нөмірі немесе атауы" aria-label="Орын іздеу">
    <div id="place-list"></div>''') + dialog('dlg-login', 'Кіру', '''    <form id="login-form">
      <p>Жиналған фотоларды көру үшін Lyceum Life аккаунтыңызбен кіріңіз.</p>
      <label for="login-iin">ЖСН</label><input id="login-iin" inputmode="numeric" autocomplete="username" maxlength="14" required>
      <label for="login-pass">Құпия сөз</label><input id="login-pass" type="password" autocomplete="current-password" required>
      <p class="msg" id="login-msg" role="status"></p>
      <button class="btn btn-primary" id="login-go">Кіру</button>
    </form>''') + dialog('dlg-add', 'Осы көрініске фото қосу', '''    <form id="add-form">
      <p>Орын: <b id="add-place"></b></p>
      <div id="add-who"><label for="add-name">Аты-жөніңіз</label><input id="add-name" autocomplete="name" minlength="5" maxlength="80" required></div>
      <div class="pair">
        <span><img id="add-view" alt="Қазір көріп тұрған 3D көрініс"><small>Қазіргі 3D көрініс, фотомен бірге сақталады</small></span>
        <span><img id="add-preview" alt="Таңдалған фото" hidden><small>Сіздің фотоңыз</small></span>
      </div>
      <label class="btn btn-light file" for="add-file"><span id="add-pick">Фото таңдау</span><input type="file" id="add-file" accept="image/*"></label>
      <label for="add-prompt">Промпт: бұл жер 3D көріністе қандай болуы керек?</label>
      <textarea id="add-prompt" maxlength="600" rows="4" placeholder="Мысалы: қабырғасы ашық жасыл, терезе жанында гүлдер тұр"></textarea>
      <p class="small">Фотода адамдардың беті көрінбесін. Фото мен аты-жөніңізді мұғалімдер ғана көреді, мұғалім фотоны ЖИ-ға (Claude) жібере алады.</p>
      <p class="msg" id="add-msg" role="status"></p>
      <button class="btn btn-primary" id="add-go">Сақтау</button>
    </form>''') + dialog('dlg-photos', 'Жиналған фотолар', f'''    <p id="photo-hint"></p>
    <select id="photo-filter" aria-label="Орын бойынша сүзу"></select>
    <p class="msg" id="photo-msg" role="status"></p>
    <div id="photo-grid"></div>
    <div id="photo-staff" hidden>
      <label for="ai-wish">Мұғалімнің тілегі (міндетті емес)</label>
      <textarea id="ai-wish" maxlength="600" rows="2"></textarea>
      <button type="button" class="btn btn-primary" id="ai-go">{icon("sparkles")}<span>ЖИ-ға жіберу<span id="ai-count"></span></span></button>
      <button type="button" class="btn btn-light" id="look-reset">Осы орынның бастапқы көрінісін қайтару</button>
    </div>
    <p class="small"><span id="photo-who"></span> <button type="button" class="link" id="btn-logout">Шығу</button></p>''') + dialog('dlg-compare', 'Салыстыру', '''    <p><b id="compare-place"></b></p>
    <div id="compare-pair"></div>
    <p id="compare-prompt"></p>''') + '</section>\n'
write('walk.html', walk_body,
      'Мектепте жүру — Қостанай Білім-Инновация лицейі',
      'Лицейдің ауласы мен кабинеттерін 3D көріністе өзіңіз жүріп аралаңыз.', app=True,
      scripts=''.join(f'<script src="{s}"></script>\n' for s in ['js/device.js', 'vendor/three.min.js', 'vendor/OrbitControls.js', *(f'js/{n}.js' for n in ['floors', 'room-names', 'dormitory', 'neighbours', 'student', 'surfaces', 'trees', 'interior', 'vehicles', 'walk-look', 'room-art', 'room-looks', 'letters', 'i18n', 'campus'])])
      + '<script>BILCampus.init(document.getElementById("campus-canvas"), { walk: true });</script>\n<script src="js/main.js"></script>\n<script src="js/walk-ui.js"></script>\n')

# ---------------------------------------------------------------- about
VALUES = [
    ('presentation', 'Берілген ұстаздар', 'Педагогтарымыз әр оқушыға шын сенеді және оқудың бүкіл жолында қолдау көрсетеді.'),
    ('star', 'Құндылыққа негізделген оқыту', 'Жалпыадамзаттық құндылықтар лицейдің оқу ортасына енгізілген.'),
    ('users', 'Отбасымен серіктестік', 'Ата-аналар — оқу үдерісінің сырттай бақылаушысы емес, белсенді қатысушысы.'),
    ('trophy', 'Олимпиадалық қозғалыс', 'Облыстықтан халықаралыққа дейінгі олимпиадаларға дайындаудың бай дәстүрі.'),
    ('globe', 'Көптілділік', 'Сабақтар қазақ, орыс, ағылшын және түрік тілдерінде өтеді.'),
    ('bird', 'Еркін орта', 'Сенімге негізделген қарым-қатынас: әркім ойын еркін айтып, мектеп өміріне қатысады.'),
]
# The lyceum's history, told on «Біз кімбіз» and in the 3D journey: (id as in STOPS of js/tour.js, icon, years, heading, text, source).
# Every line needs a published source; the 1994 date also agrees with the 25th anniversary in 2019 («Костанай-Агро»).
FORBES = ('Forbes Kazakhstan', 'https://forbes.kz/articles/mof_blm-innovatsiya_kachestvennoe_obrazovanie_osoznannoe_vospitanie')
QAGRO22 = ('«Костанай-Агро»', 'https://qagro.kz/2022/03/20/stazdy-etken-zhaly-pas/')
HISTORY = [
    ('history', 'calendar', '1992', 'Желінің басталуы', 'Лицейлер желісі 1992 жылы құрылды. Бұрын олар қазақ-түрік лицейлері (КТЛ) деп аталған. Ұзақ жылғы даму желіні Қазақстандағы ең табысты мектептер желілерінің біріне айналдырды.', FORBES),
    ('founded', 'landmark', '1994', 'Қостанайда лицей ашылды', '1994 жылғы 18 мамырда облыс әкімшілігі басшысының қаулысымен Қостанайда қазақ-түрік лицейі ашылды. Ол №58 балабақшаның негізінде құрылып, 90 оқушы қабылдауға арналды.', ('«Наша Газета»', 'https://ng.kz/articles/article-20613')),
    ('growth', 'bed-double', '2004–2005', 'Жатақхана іске қосылды', '2004 жылы барлық оқушы сиятын жатақхана іске қосылды. 2005 жылы лицей «Қостанай дарыны» өңірлік ғылыми-практикалық орталығының құрамына енді.', QAGRO22),
    ('renamed', 'school', '2016', 'Жаңа атау', '2016 жылғы қазанда елдегі барлық қазақ-түрік лицейі «Білім-Инновация» лицейі болып өзгерді.', ('Informburo.kz', 'https://informburo.kz/novosti/mon-rk-blm-innovaciya-licey-polnostyu-kazahstanskie-zavedeniya.html')),
    ('alumni', 'users', '2019–2022', '25 жылдық және түлектер', '2019 жылы лицей 25 жылдығын атап өтті, 2020 жылы «Qostanay Alumni» түлектер қауымдастығы құрылды. 1998–2019 жылдары лицейді 1103 түлек бітірді. Түлектер сынып бөлмелерін жөндеуге, олимпиада бөлмелері мен футбол алаңына көмектеседі. 2021–2022 оқу жылында жатақханада күрделі жөндеу жүрді.', QAGRO22),
    ('today', 'sprout', 'Бүгін', 'Үздік олимпиадалық мектептердің қатарында', '2025–2026 оқу жылының қорытындысы бойынша лицей Қазақстанның үздік олимпиадалық мектептерінің қатарына енді.', ('«Наш Костанай»', 'https://top-news.kz/uchashhiesya-kostanajskoj-oblasti-zavoevali-dvadczat-tri-medali-na-mezhdunarodnyh-i-nauchnyh-olimpiadah/')),
]
NETWORK = 'Бүгінде желіде Қазақстан бойынша 35 лицей бар. Олардың жұмысын «Білім-Инновация» халықаралық қоғамдық қоры үйлестіреді.'
def source(src): return f'Дереккөз: <a href="{src[1]}" target="_blank" rel="noopener">{src[0]}</a>'

about_text = '''
<section class="section" id="mission">
  <div class="container split">
    <div>
      <h2>Ортақ жарқын болашақ үшін</h2>
      <p>Қостанай Білім-Инновация лицейі — «Білім-Инновация» халықаралық қоғамдық қорының мамандандырылған мектептер желісінің бөлігі. Біз әр оқушы өз әлеуетін аша алатын орта құрамыз.</p>
      <p>Миссиямыз — сапалы білім, көптілділік, олимпиадалық қозғалыс және құндылыққа негізделген тәрбие арқылы жан-жақты дамыған тұлға қалыптастыру.</p>
      <p>Лицейде оқу <b>толығымен тегін</b>, ал жатақхана әр оқушыға беріледі.</p>
    </div>
    <img src="images/gallery/school.jpg" alt="Лицейдің басты кіреберісі" loading="lazy">
  </div>
</section>

<section class="section section-soft" id="values">
  <div class="container">
    <div class="section-head center"><h2>Неге бізді таңдайды</h2><p class="lead">Лицейдегі білім беру негізделген алты құндылық</p></div>
    <div class="grid grid-3">
''' + ''.join(f'      <div class="card"><span class="icon">{icon(i)}</span><h3>{t}</h3><p>{d}</p></div>\n' for i, t, d in VALUES) + '''    </div>
  </div>
</section>

<section class="section" id="history">
  <div class="container">
    <div class="section-head"><h2>Біздің жол</h2><p class="lead">1994 жылғы алғашқы 90 орыннан бүгінгі күнге дейін</p></div>
    <div class="grid grid-3">
''' + ''.join(f'      <div class="card"><span class="icon">{icon(ic)}</span><h3>{"" if y == "Бүгін" else y + " · "}{t}</h3><p>{d}</p>{"<p>" + NETWORK + "</p>" if id == "today" else ""}<p class="stats-note">{source(src)}</p></div>\n' for id, ic, y, t, d, src in HISTORY) + '''    </div>
  </div>
</section>

<section class="section section-soft" id="alumni">
  <div class="container split">
    <div>
      <h2>Түлектер</h2>
      <p>2020 жылы «Qostanay Alumni» түлектер қауымдастығы құрылды.</p>
      <p>Түлектер сынып бөлмелерін жөндеуге, олимпиада бөлмелері мен футбол алаңына көмектеседі.</p>
      <p class="stats-note">''' + source(QAGRO22) + '''</p>
    </div>
    <div class="grid grid-2">
      <div class="card"><h3 style="color:var(--orange)">1103</h3><p>түлек, 1998–2019</p></div>
      <div class="card"><h3 style="color:var(--orange)">2020</h3><p>қауымдастық құрылған жыл</p></div>
    </div>
  </div>
</section>

<section class="section" id="uniform">
  <div class="container split">
    <img src="images/uniform/pupils.webp" alt="Лицей формасындағы оқушылар, 3D сурет" loading="lazy">
    <div>
      <h2>Мектеп формасы</h2>
      <p>Лицей оқушысы сыдырмалы қою көк бомбер мен қара шалбар киеді.</p>
      <p>Бомбердің жағасы мен жеңінде екі ақ жолақ, кеудесінде лицейдің дөңгелек ақ логотипі бар.</p>
    </div>
  </div>
</section>

<section class="section-dark" style="padding:48px 0">
  <div class="container stats">
    <div class="stat"><b>35</b><span>лицей Қазақстан бойынша</span></div>
    <div class="stat"><b>4 558</b><span>халықаралық олимпиада медалі</span></div>
    <div class="stat"><b>1 221</b><span>түлек 2025 жылы мемлекеттік грант алды</span></div>
    <div class="stat"><b>179</b><span>түлек 2025 жылы Назарбаев Университетіне түсті</span></div>
  </div>
  <p class="container stats-note">Бүкіл желінің көрсеткіштері. Дереккөз: <a href="https://bil.edu.kz" target="_blank" rel="noopener">bil.edu.kz</a></p>
</section>
''' + CTA
# written below, after the pages its booklets tell about

# ---------------------------------------------------------------- teachers
teachers_body = '''<section class="staff">
  <h1>Педагогтар ұжымы</h1>
  <div class="staff-bar container">
    <fieldset class="switch"><legend>Оқу жылы</legend>''' + ''.join(f'<label><input type="radio" name="year" value="{y}"{" checked" if i == 0 else ""}>{y}</label>' for i, y in enumerate(STAFF)) + '''</fieldset>
    <fieldset class="switch groups"><legend>Бағыты</legend><label><input type="radio" name="group" value="all" checked>Барлығы</label><label class="adm"><input type="radio" name="group" value="adm">Әкімшілік</label><label class="nat"><input type="radio" name="group" value="nat">Жаратылыстану</label><label class="hum"><input type="radio" name="group" value="hum">Гуманитарлық</label></fieldset>
  </div>
''' + ''.join(staff_year(y) for y in STAFF) + '''</section>

<section class="section">
  <div class="container split">
    <div>
      <h2>Ісіне берілген педагогтар</h2>
      <p>Ұстаздарымыз білімнің маңызы мен мұғалім миссиясына шын сенеді, оқушылардың өміріне қызығушылық танытып, тәжірибесімен бөліседі.</p>
      <p>Олардың шәкірттері жыл сайын облыстық, республикалық және халықаралық олимпиадаларда жүлделі орындарға ие болады.</p>
      <div class="grid grid-2" style="margin-top:20px">
        <div class="card"><h3 style="color:var(--orange)">30+</h3><p>педагог</p></div>
        <div class="card"><h3 style="color:var(--orange)">3+</h3><p>тіл — әр педагог біледі</p></div>
        <div class="card"><h3 style="color:var(--orange)">100+</h3><p>шәкірт олимпиада жүлдегері атанды</p></div>
        <div class="card"><h3 style="color:var(--orange)">8 жыл</h3><p>орташа еңбек өтілі</p></div>
      </div>
    </div>
    <img src="images/gallery/olympiad-winners.jpg" alt="Олимпиада жүлдегерлері мен олардың ұстаздары" loading="lazy">
  </div>
</section>

<section class="section section-soft">
  <div class="container">
    <div class="section-head"><h2>Біз қалай жұмыс істейміз</h2></div>
    <div class="steps">
      <div class="card step"><h3>Үздіксіз даму</h3><p>Ұстаздарымыз біліктілігін үнемі арттырып, Қазақстан бойынша кәсіби конференцияларға қатысады.</p></div>
      <div class="card step"><h3>Жеке көзқарас</h3><p>Әр оқушы ерекше. Педагогтар оқушының күшті жақтарын зерттеп, оқуды соған сай құрады.</p></div>
      <div class="card step"><h3>Инновациялық әдістер</h3><p>Заманауи білім беру технологиялары, жобалық оқыту және сыни ойлау әдістері.</p></div>
    </div>
  </div>
</section>
'''
write('teachers.html', teachers_body, 'Ұстаздар — Қостанай Білім-Инновация лицейі',
      'Қостанай Білім-Инновация лицейінің басшылығы мен педагогтары.')

# ---------------------------------------------------------------- admission
admission_body = page_hero(f'{ADMISSION["year"]} оқу жылына қабылдау', 'Қазір 6-сыныпта оқитын ұлдар емтихан тапсырып, лицейдің 7-сыныбына түседі. Іріктеу бір кезеңнен тұрады: бір емтихан, соның нәтижесімен рейтинг жасалады.', 'Қабылдау', 'olympiad-winners', DATES) + f'''
<section class="section">
  <div class="container">
    <div class="section-head"><h2>Қалай тіркелуге болады</h2><p class="lead">Тіркелу тек bilemtihan.kz сайтында жүреді. Соңғы күнге қалдырмаңыз.</p></div>
    <ol class="steps">
      <li class="card step"><h3>Сайтқа кіріңіз</h3><p><a href="{EXAM_SITE}" target="_blank" rel="noopener">bilemtihan.kz</a> сайтын ашыңыз.</p></li>
      <li class="card step"><h3>Өтінім толтырыңыз</h3><p>Онлайн форманы және конкурсқа қатысу өтінімін ата-ана толтырады.</p></li>
      <li class="card step"><h3>Лицей мен тілді таңдаңыз</h3><p>Қостанай лицейін және емтихан тілін белгілеңіз: қазақ немесе орыс тілі.</p></li>
      <li class="card step"><h3>Рұқсаттаманы басып шығарыңыз</h3><p>Ол тіркелген соң 3 күн ішінде ата-ананың WhatsApp нөміріне немесе поштасына келеді. Қағаз рұқсаттамасыз емтиханға кіргізбейді.</p></li>
    </ol>
  </div>
</section>

<section class="section section-soft">
  <div class="container grid grid-2">
    <div class="card"><h2>Тіркелуге керек құжаттар</h2>
      <ul class="ticks">
        <li>{icon("check")}<span>Өтініш формасы, bilemtihan.kz сайтында бар</span></li>
        <li>{icon("check")}<span>ЖСН көрсетілген туу туралы куәлік, тек .pdf</span></li>
        <li>{icon("check")}<span>3×4 фотосурет, .jpg немесе .jpeg</span></li>
      </ul></div>
    <div class="card"><h2>Емтихан күні алып келіңіз</h2>
      <ul class="ticks">
        <li>{icon("check")}<span>Туу туралы куәліктің түпнұсқасы</span></li>
        <li>{icon("check")}<span>Қағазға басылған рұқсаттама</span></li>
        <li>{icon("check")}<span>Қара немесе көк сиялы қалам</span></li>
      </ul></div>
  </div>
</section>

<section class="section">
  <div class="container split">
    <div>
      <h2>Емтихан қалай өтеді</h2>
      <p>Емтихан қағаз түрінде, қазақ немесе орыс тілінде өтеді. Әр сұрақта 5 жауап нұсқасы бар.</p>
      <table class="facts">
        <tr><th scope="row">Математика және логика</th><td>50 сұрақ</td></tr>
        <tr><th scope="row">Оқу сауаттылығы</th><td>10 сұрақ</td></tr>
        <tr><th scope="row">Уақыты</th><td>110 минут</td></tr>
        <tr><th scope="row">Дұрыс жауап</th><td>+4 балл</td></tr>
        <tr><th scope="row">Қате жауап</th><td>−1 балл</td></tr>
        <tr><th scope="row">Бос қалған сұрақ</th><td>0 балл</td></tr>
        <tr><th scope="row">Ең жоғары балл</th><td>240</td></tr>
      </table>
    </div>
    <form class="card calc" id="score-calc">
      <h2>Баллыңды есепте</h2>
      <output class="calc-score" for="calc-right calc-wrong"><b data-score>158</b> / 240</output>
      <label for="calc-right">Дұрыс жауап: <b data-right>42</b></label>
      <input type="range" id="calc-right" min="0" max="60" value="42">
      <label for="calc-wrong">Қате жауап: <b data-wrong>10</b></label>
      <input type="range" id="calc-wrong" min="0" max="60" value="10">
      <p>Бос қалғаны: <b data-blank>8</b>. Бұл ресми нәтиже емес, жаттығуға арналған есеп.</p>
    </form>
  </div>
</section>

<section class="section section-soft">
  <div class="container" style="max-width:820px">
    <div class="section-head"><h2>Жиі қойылатын сұрақтар</h2></div>
    <div class="faq">
      <details><summary>Лицейде оқу ақылы ма?</summary><p>Жоқ, лицейде оқу толығымен тегін.</p></details>
      <details><summary>Басқа қалалық оқушыларға жатақхана бар ма?</summary><p>Жатақхана лицейдің әр оқушысына беріледі. Жатақханада тұру — лицейдегі өмір мен оқудың ажырамас бөлігі.</p></details>
      <details><summary>Оқу қай тілде жүреді?</summary><p>Сабақтар қазақ, орыс, ағылшын және түрік тілдерінде өтеді.</p></details>
      <details><summary>Емтихан тегін бе?</summary><p>Иә, емтихан тегін.</p></details>
      <details><summary>Түсу үшін қанша балл жинау керек?</summary><p>Шекті балл жоқ. Рейтингте ең жоғары нәтиже көрсеткен оқушылар қабылданады, олардың саны лицейдегі орынға байланысты.</p></details>
      <details><summary>Мектептегі бағалар ескеріле ме?</summary><p>Жоқ, іріктеу кезінде мектептегі үлгерім қаралмайды.</p></details>
      <details><summary>Емтихан үлгісін қайдан көруге болады?</summary><p>Байқау тестілері bilemtihan.kz сайтында жарияланады.</p></details>
      <details><summary>Тіркелгенде қате жіберсем ше?</summary><p>Лицейге хабарласыңыз, қатені түзетуге көмектесеміз.</p></details>
      <details><summary>Апелляция беруге бола ма?</summary><p>Иә, ол үшін лицейге хабарласыңыз. Тапсырмалардың мазмұны мен құрылымы бойынша апелляция қабылданбайды.</p></details>
      <details><summary>Басқа мектептен ауысуға бола ма?</summary><p>Лицейге тек 6-сыныпты бітірген соң түсуге болады. Ерекше жағдайларда қабылдау комиссиясына хабарласыңыз.</p></details>
      <details><summary>Емтихан нәтижесі қашан шығады?</summary><p><b>{ADMISSION["result"]}</b> күні bilemtihan.kz сайтындағы жеке парақшаңызда шығады.</p></details>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="cta">
      <div><h2>Қабылдау комиссиясы</h2><p>Түсу туралы кез келген сұрақ бойынша хабарласыңыз · Дс–Жм: 09:00–18:00</p></div>
      <a class="btn btn-primary" href="{PHONE_HREF}">{icon("phone")} {PHONE}</a>
    </div>
  </div>
</section>
'''
write('admission.html', admission_body, 'Қабылдау — Қостанай Білім-Инновация лицейі',
      'Қостанай Білім-Инновация лицейіне түсу: тіркелу, қабылдау емтиханы, нәтижелер және жиі қойылатын сұрақтар.')

# ---------------------------------------------------------------- life
CLUBS = [
    ('palette', 'Шығармашылық клуб', 'Art Club үйірмесінде сурет салу дағдысын және шығармашылық ойлауды дамытасың.'),
    ('trophy', 'Олимпиадаға дайындық', 'Ұнайтын пәніңді таңдап, өзің сияқты қызығатын достарыңмен бірге олимпиадаларға дайындаласың.'),
    ('messages-square', 'Дебат клубы', 'Шешендік өнер мен сыни ойлау дағдыларын дамытасың.'),
    ('dumbbell', 'Спорт секциялары', 'Дене дағдыларыңды дамытып, жарыстарда лицей құрамасы атынан ойнайсың.'),
    ('bot', 'Робототехника', 'Бағдарламалауды және робот құрастыруды үйреніп, жарыстарға қатысасың.'),
    ('mic', 'TED Talks', 'Көпшілік алдында сөйлеу дағдысын жетілдіріп, идеяларыңмен бөлісіп, тілді дамытасың.'),
]
OLYMPIAD_CLUB = 'Олимпиадаға дайындық'     # told on study.html, not among the clubs of life.html
SUPPORT = [
    ('house', 'Бір отбасы', 'Лицейде достық пен өзара көмек атмосферасы бар. Жоғары сынып оқушылары кішілерге көмектеседі, ұстаздар әрқашан қолдауға дайын.'),
    ('brain', 'Психологиялық қолдау', 'Лицейде психолог бар: әр оқушы оған кез келген уақытта жүгіне алады.'),
    ('compass', 'Тәлімгер', 'Бір емес, бірнеше буын олимпиадашыларды тәрбиелеген тәжірибелі ұстаздар оқушыға жеңіске бағыт береді.'),
    ('utensils', 'Толыққанды тамақтану', 'Оқушылар нутрициолог құрастырған, барлық нормаға сай күніне алты рет тамақтанады.'),
    ('stethoscope', 'Медицина және денсаулық', 'Медпункт дүйсенбіден жұмаға дейін 09:00–17:00 аралығында жұмыс істейді.'),
    ('bed-double', 'Жатақхана', 'Тұрақты тамақ, медицина қызметкерлері және тәртіпті қадағалайтын тәрбиешілер — басқа қалалық балаларға жайлы орта.'),
]
DAY = [('Тіркелу', '08:20–08:30'), ('1–2-сабақ', '08:30–10:05'), ('Үлкен үзіліс', '10:05–10:35'), ('3–4-сабақ', '10:35–12:10'), ('5-сабақ және түскі ас', '12:15–13:45'),
       ('6–9-сабақ', '13:50–17:05'), ('Бірінші этюд', '19:00–19:45'), ('Екінші этюд', '20:00–20:45')]
life_body = page_hero('Мектеп өмірі', 'Лицей оқушыға қажеттінің бәрін береді: үйірмелер, спорт және күндіз-түні қолдау.', 'Мектеп өмірі', 'football', TOUR_BTN) + '''
<section class="section">
  <div class="container">
    <div class="section-head"><h2>Үйірмелер мен секциялар</h2><p class="lead">Оқу бағдарламасынан тыс өзіңді дамыт — жаныңа жақынын таңда.</p></div>
    <div class="grid grid-3">
''' + ''.join(f'      <div class="card"><span class="icon">{icon(i)}</span><h3>{t}</h3><p>{d}</p></div>\n' for i, t, d in CLUBS if t != OLYMPIAD_CLUB) + '''    </div>
  </div>
</section>

<section class="section section-soft" id="sport">
  <div class="container split">
    <div>
      <h2>Лицей құрамасы</h2>
      <p>Лицей аумағында футбол, баскетбол және волейбол алаңдары, ашық аспан астындағы тренажер аймағы және спорт залы бар.</p>
      <p>Спорт секцияларында оқушылар дене дағдыларын дамытып, қалалық және облыстық жарыстарда лицей атынан ойнайды.</p>
      <a class="btn btn-ghost" href="index.html">Алаңдарды 3D-де көру</a>
    </div>
    <img src="images/gallery/football.jpg" alt="Лицей футбол командасы кубокпен" loading="lazy">
  </div>
</section>

<section class="section" id="dorm">
  <div class="container">
    <div class="section-head"><h2>Біз әрқашан қасыңдамыз</h2><p class="lead">Мұндағы әр қызметкер оқушылардың дамуы үшін жұмыс істейді.</p></div>
    <div class="grid grid-3">
''' + ''.join(f'      <div class="card"><span class="icon">{icon(i)}</span><h3>{t}</h3><p>{d}</p></div>\n' for i, t, d in SUPPORT) + '''    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head"><h2>Ата-аналар — біздің команданың бөлігі</h2>
    <p class="lead">Қостанай Білім-Инновация лицейінде ата-аналар білім беру үдерісінің толыққанды серіктесі және мектеп өмірінде маңызды рөл атқарады. Олар ата-аналар кеңесі мен қоғам өміріне белсенді қатысады.</p></div>
  </div>
</section>
''' + CTA
write('life.html', life_body, 'Мектеп өмірі — Қостанай Білім-Инновация лицейі',
      'Қостанай Білім-Инновация лицейіндегі үйірмелер, спорт, жатақхана және оқушыларды қолдау.')

# ---------------------------------------------------------------- study
study_body = page_hero('Оқу үдерісі', 'Сабақтар, кешкі дайындық және олимпиадалар.', 'Оқу үдерісі', 'olympiad-winners') + '''
<section class="section" id="day">
  <div class="container split day">
    <div>
      <h2>Лицейдегі бір күн</h2>
      <p>Сабақтар қазақ, орыс, ағылшын және түрік тілдерінде өтеді.</p>
      <p>Дүйсенбіден жұмаға дейін күн сайын 45 минуттан 9 сабақ болады. Түскі ас екі ауысыммен беріледі: 12:15 және 13:00.</p>
      <p>Кешкі дайындық сабақтары (этюд) дүйсенбіден бейсенбіге дейін өтеді.</p>
    </div>
    <table class="facts">
''' + ''.join(f'      <tr><th scope="row">{t}</th><td>{h}</td></tr>\n' for t, h in DAY) + '''    </table>
  </div>
</section>

<section class="section section-soft" id="olympiad">
  <div class="container split">
    <img src="images/gallery/olympiad-winners.jpg" alt="Олимпиада жүлдегерлері ұстаздарымен" loading="lazy">
    <div>
      <h2>Олимпиадалық қозғалыс</h2>
      <p>Қостанай Білім-Инновация лицейінің республикалық және халықаралық олимпиадаларға қатысудың бай дәстүрі бар. Оқушыларымыз жыл сайын облыстық, республикалық және халықаралық олимпиадаларда жүлделі орындар алады.</p>
      <p>Ұстаздарымыздың 100-ден астам шәкірті олимпиадалардың жүлдегері атанды.</p>
      <p>''' + next(d for _, t, d in CLUBS if t == OLYMPIAD_CLUB) + '''</p>
      <a class="btn btn-ghost" href="achievements.html">Медальдар мен марапаттар</a>
    </div>
  </div>
</section>
''' + CTA
write('study.html', study_body, 'Оқу үдерісі — Қостанай Білім-Инновация лицейі',
      'Қостанай Білім-Инновация лицейіндегі сабақ кестесі, оқу тілдері және олимпиадаға дайындық.')

# ---------------------------------------------------------------- achievements (every line has a published source)
MIN = ('Оқу-ағарту министрлігі', 'https://www.gov.kz/memleket/entities/edu/press/news/details/1242336?lang=kk')
NASH = ('«Наш Костанай»', 'https://top-news.kz/uchashhiesya-kostanajskoj-oblasti-zavoevali-dvadczat-tri-medali-na-mezhdunarodnyh-i-nauchnyh-olimpiadah/')
KST = ('«Костанайские новости»', 'https://kstnews.kz/blestyashhe-vystupili-v-astane-na-respublikanskoj-olimpiade-po-fizike-i-biologii-kostanajskie-shkolniki/')
INFORM = ('Казинформ', 'https://www.inform.kz/ru/shkol-nik-iz-kostanaya-voshel-v-chislo-sil-neyshih-znatokov-matematiki-v-mire_a4089256')
KAZPRAVDA = ('«Казахстанская правда»', 'https://kazpravda.kz/n/dvazhdy-prizerom-prestizhnoy-mirovoy-olimpiady-po-matematike-stal-shkolnik-iz-kostanaya/')
QAGRO = ('«Костанай-Агро»', 'https://qagro.kz/2024/05/02/zhan-dautov-iz-kostanajskogo-litseya-internata-bilim-innovatsiya-poluchil-zolotuyu-medal-na-balkanskoj-matematicheskoj-olimpiade/')
PLACE = {'gold': 'Алтын', 'silver': 'Күміс', 'bronze': 'Қола'}
MEDALS = [
    ('Халықаралық олимпиадалар', [
        ('Таир Абдикадыр', 'Физика', [('2026', 'gold', 'Халықаралық Жәутіков олимпиадасы', NASH), ('2026', 'silver', 'Еуропа физика олимпиадасы (EuPhO)', MIN), ('2026', 'bronze', 'Азия физика олимпиадасы', NASH)]),
        ('Абзал Өжентай', 'Физика', [('2026', 'gold', 'Халықаралық Жәутіков олимпиадасы', NASH)]),
        ('Жан Даутов', 'Математика', [('2024', 'gold', 'Балқан математика олимпиадасы', QAGRO), ('2024', 'bronze', 'Халықаралық математика олимпиадасы (IMO)', KAZPRAVDA), ('2023', 'bronze', 'Халықаралық математика олимпиадасы (IMO)', INFORM), ('2023', 'gold', 'Азия-Тынық мұхиты математика олимпиадасы', INFORM), ('2023', 'silver', 'Халықаралық Жәутіков олимпиадасы', INFORM), ('2023', 'silver', '«Жібек жолы» халықаралық олимпиадасы', INFORM)]),
    ]),
    ('Республикалық олимпиада', [
        ('Таир Абдикадыр', 'Физика', [('2026', 'silver', 'Қорытынды кезең', KST)]),
        ('Расул Уразалин', 'Физика', [('2026', 'silver', 'Қорытынды кезең', KST)]),
        ('Абзал Өжентай', 'Физика', [('2026', 'bronze', 'Қорытынды кезең', KST)]),
        ('Алихан Саматов', 'Математика', [('2026', 'bronze', 'Қорытынды кезең', KST)]),
    ]),
]
def medal_rows(people):
    return ''.join(f'''      <div class="winner"><div><h3>{n}</h3><p>{subj}</p></div><ul>
''' + ''.join(f'''        <li><span class="year">{y}</span><span class="medal medal-{m}">{PLACE[m]}</span><span class="event"><b>{t}</b><a href="{src[1]}" target="_blank" rel="noopener">{src[0]}</a></span></li>
''' for y, m, t, src in rows) + '      </ul></div>\n' for n, subj, rows in people)
achievements_body = page_hero('Жетістіктер', 'Оқушыларымыздың олимпиадалардағы медальдары мен ұстаздарымыздың марапаттары. Әр жолда дереккөзі көрсетілген.', 'Жетістіктер', 'medals') + ''.join(f'''
<section class="section{' section-soft' if k else ''}">
  <div class="container">
    <div class="section-head"><h2>{t}</h2></div>
    <div class="winners">
{medal_rows(ppl)}    </div>
  </div>
</section>
''' for k, (t, ppl) in enumerate(MEDALS)) + '''
<section class="section">
  <div class="container split">
    <img src="images/teachers/2026-2027/Bekturganov_Kuanysh.jpg" alt="Бектұрғанов Қуаныш" loading="lazy" class="portrait">
    <div>
      <h2>«Үздік педагог — 2026»</h2>
      <p>Тарих пәнінің мұғалімі Қуаныш Берікболатұлы Бектұрғанов республикалық байқаудың жеңімпазы атанды.</p>
      <p><a href="https://informburo.kz/novosti/kto-vosel-v-cislo-lucsix-pedagogov-strany-i-polucit-43-mln-tenge-polnyi-spisok-pobeditelei" target="_blank" rel="noopener">Informburo.kz</a></p>
      <p>2025–2026 оқу жылының қорытындысы бойынша лицей Қазақстанның үздік олимпиадалық мектептерінің қатарына енді.</p>
      <p><a href="''' + NASH[1] + '''" target="_blank" rel="noopener">«Наш Костанай»</a></p>
    </div>
  </div>
</section>
''' + CTA
write('achievements.html', achievements_body, 'Жетістіктер — Қостанай Білім-Инновация лицейі',
      'Лицей оқушыларының халықаралық және республикалық олимпиадалардағы медальдары, ұстаздардың марапаттары.')

# ---------------------------------------------------------------- gallery
gallery_body = page_hero('Галерея', 'Лицей өмірінен суреттер: жеңістер, мерекелер және күнделікті сәттер.', 'Галерея', 'medals') + '''
<section class="section">
  <div class="container">
    <div class="gallery">
''' + ''.join(f'      <figure><button type="button" aria-label="Үлкейту: {html.escape(c)}"><img src="images/gallery/{f}" alt="{html.escape(c)}" loading="lazy"></button><figcaption>{html.escape(c)}</figcaption></figure>\n' for f, c in GALLERY) + '''    </div>
    <p style="margin-top:24px">Көбірек сурет пен жаңалық — <a href="''' + INSTA + '''" target="_blank" rel="noopener">Instagram парақшамызда</a>.</p>
  </div>
</section>
<dialog class="lightbox" id="lightbox"><button class="close" aria-label="Жабу">''' + icon('x') + '''</button><figure style="margin:0"><img alt=""><p></p></figure></dialog>
'''
write('gallery.html', gallery_body, 'Галерея — Қостанай Білім-Инновация лицейі',
      'Қостанай Білім-Инновация лицейінің өмірінен суреттер.')

# ---------------------------------------------------------------- tour: a day at the lyceum as a flight through the 3D model (js/tour.js)
# The gallery always shows one moment (DATE in js/tour.js), so its picture while loading is the summer day one
TOUR_START = START.replace('t.getUTCMonth() + 1', '6').replace('t.getUTCHours() + t.getUTCMinutes() / 60', '18')
assert TOUR_START.count('= 6,') == TOUR_START.count('= 18;') == 1
# Everything from the pages «Лицей туралы», «Мектеп өмірі» and «Оқу үдерісі», each piece told in the room it is about.
told = set()
def told_of(rows, title, tag='h2'):     # a piece of VALUES, CLUBS or SUPPORT with its heading
    told.add(title)
    return f'<{tag}>{title}</{tag}><p>' + next(d for _, t, d in rows if t == title) + '</p>'
def day_rows(rows):
    return '<table class="facts">' + ''.join(f'<tr><th scope="row">{t}</th><td>{h}</td></tr>' for t, h in rows) + '</table>'
def more(href, text): return f'<p><a class="btn btn-light" href="{href}">{text} {icon("arrow-right")}</a></p>'

CHAPTERS = [    # the icons of the gallery: (ch as in STOPS of js/tour.js, icon, name, what is inside)
    ('history', 'landmark', 'Лицей тарихы', 'Ғимарат көз алдыңызда салынады'),
    ('mission', 'heart', 'Миссия және құндылықтар', 'Лицей не үшін құрылған'),
    ('study', 'presentation', 'Оқу', 'Тілдер, ұстаздар, сабақ кестесі'),
    ('olympiad', 'trophy', 'Олимпиада', 'Дайындық және жетістіктер'),
    ('food', 'utensils', 'Тамақтану', 'Күніне алты рет, асхана уақыты'),
    ('clubs', 'palette', 'Үйірмелер', 'Робототехника, өнер, TED, дебат'),
    ('sport', 'dumbbell', 'Спорт', 'Секциялар, алаңдар, құрама'),
    ('dorm', 'bed-double', 'Жатақхана', 'Бөлмелер және кешкі өмір'),
    ('support', 'hand-heart', 'Қолдау', 'Психолог, тәлімгер, медпункт'),
]
TOUR = [    # (id as in STOPS of js/tour.js, chapter, icon, place, card)
    *((id, 'history', ic, 'Лицей аумағы', f'<h2>{"" if y == "Бүгін" else y + " · "}{t}</h2><p>{d}</p>' + (f'<p>{NETWORK}</p>' if id == 'today' else '')
        + f'<p class="small">{"3D көріністе лицейдің қазіргі ғимараты салынады. " if id == "founded" else ""}{source(src)}</p>') for id, ic, y, t, d, src in HISTORY),
    ('numbers', 'history', 'chart-no-axes-column', 'Лицей аумағы', '<h2>Желі сандармен</h2><dl class="tour-numbers"><div><dt>35</dt><dd>лицей Қазақстан бойынша</dd></div><div><dt>4 558</dt><dd>халықаралық олимпиада медалі</dd></div><div><dt>1 221</dt><dd>түлек 2025 жылы мемлекеттік грант алды</dd></div><div><dt>179</dt><dd>түлек 2025 жылы Назарбаев Университетіне түсті</dd></div></dl>'
        '<p class="small">Бүкіл желінің көрсеткіштері. Дереккөз: <a href="https://bil.edu.kz" target="_blank" rel="noopener">bil.edu.kz</a></p>'),
    ('mission', 'mission', 'heart', 'Басты кіреберіс, 1-қабат', '<h2>Ортақ жарқын болашақ үшін</h2><p>Қостанай Білім-Инновация лицейі — «Білім-Инновация» халықаралық қоғамдық қорының мамандандырылған мектептер желісінің бөлігі. Біз әр оқушы өз әлеуетін аша алатын орта құрамыз.</p>'
        '<p>Миссиямыз — сапалы білім, көптілділік, олимпиадалық қозғалыс және құндылыққа негізделген тәрбие арқылы жан-жақты дамыған тұлға қалыптастыру.</p><p><b>Лицейде оқу толығымен тегін, ал жатақхана әр оқушыға беріледі.</b></p>'),
    ('values', 'mission', 'book-open', '106 · Кітапхана', told_of(VALUES, 'Құндылыққа негізделген оқыту') + told_of(VALUES, 'Еркін орта', 'h3')),
    ('languages', 'study', 'languages', '112 · Ағылшын кабинеті', told_of(VALUES, 'Көптілділік')),
    ('teachers', 'study', 'presentation', 'Мұғалімдер бөлмесі, 2-қабат', told_of(VALUES, 'Берілген ұстаздар') + more('teachers.html', 'Ұстаздармен танысу')),
    ('day', 'study', 'clock', 'Холл, 4-қабат', '<h2>Лицейдегі бір күн</h2><p>Дүйсенбіден жұмаға дейін күн сайын 45 минуттан 9 сабақ болады.</p>' + day_rows(DAY)),
    ('olympiad', 'olympiad', 'trophy', '301 · Олимпиада бөлмесі', told_of(VALUES, 'Олимпиадалық қозғалыс') + '<p>Оқушыларымыз жыл сайын облыстық, республикалық және халықаралық олимпиадаларда жүлделі орындар алады. Ұстаздарымыздың 100-ден астам шәкірті олимпиадалардың жүлдегері атанды.</p>' + more('achievements.html', 'Медальдар мен марапаттар')),
    ('prep', 'olympiad', 'graduation-cap', '17 · Олимпиада бөлмесі', told_of(CLUBS, 'Олимпиадаға дайындық') + '<h3>Кешкі дайындық</h3><p>Кешкі дайындық сабақтары (этюд) дүйсенбіден бейсенбіге дейін өтеді.</p>' + day_rows(DAY[6:])),
    ('food', 'food', 'utensils', 'Оқушылар асханасы', told_of(SUPPORT, 'Толыққанды тамақтану')),
    ('lunch', 'food', 'clock', 'Оқушылар асханасы', '<h2>Асхана уақыты</h2><p>Түскі ас екі ауысыммен беріледі: 12:15 және 13:00.</p>' + day_rows(d for d in DAY if d[0] in ('Үлкен үзіліс', '5-сабақ және түскі ас'))),
    ('robots', 'clubs', 'bot', '203 · STEM зертханасы', told_of(CLUBS, 'Робототехника') + told_of(CLUBS, 'Шығармашылық клуб', 'h3')),
    ('stage', 'clubs', 'mic', 'Актзал, 2-қабат', told_of(CLUBS, 'TED Talks') + told_of(CLUBS, 'Дебат клубы', 'h3')),
    ('sport', 'sport', 'dumbbell', 'Спортзал, 2-қабат', told_of(CLUBS, 'Спорт секциялары')),
    ('team', 'sport', 'goal', 'Футбол алаңы', '<h2>Лицей құрамасы</h2><p>Лицей аумағында футбол, баскетбол және волейбол алаңдары, ашық аспан астындағы тренажер аймағы және спорт залы бар.</p><p>Спорт секцияларында оқушылар дене дағдыларын дамытып, қалалық және облыстық жарыстарда лицей атынан ойнайды.</p>'),
    ('dorm', 'dorm', 'bed-double', 'Жатақхана, 1-қабат', told_of(SUPPORT, 'Жатақхана') + '<p>Жатақхана лицейдің әр оқушысына беріледі. Жатақханада тұру — лицейдегі өмір мен оқудың ажырамас бөлігі.</p>'),
    ('family', 'dorm', 'house', 'Шай бөлмесі, 2-қабат', told_of(SUPPORT, 'Бір отбасы')),
    ('night', 'dorm', 'bed-double', 'Тұрғын бөлме, 2-қабат', '<h2>Тұрғын бөлме</h2><p>Бір бөлмеде төрт оқушы тұрады. Әрқайсысының өз төсегі, шкафы және тумбасы бар.</p>'),
    ('support', 'support', 'brain', '205 · Психолог бөлмесі', told_of(SUPPORT, 'Психологиялық қолдау') + told_of(SUPPORT, 'Тәлімгер', 'h3')),
    ('parents', 'support', 'users', 'Оқу корпусының холлы, 1-қабат', '<h2>Ата-аналар — біздің команданың бөлігі</h2><p>Қостанай Білім-Инновация лицейінде ата-аналар білім беру үдерісінің толыққанды серіктесі және мектеп өмірінде маңызды рөл атқарады. Олар ата-аналар кеңесі мен қоғам өміріне белсенді қатысады.</p>'),
    ('health', 'support', 'stethoscope', '3 · Медпункт', told_of(SUPPORT, 'Медицина және денсаулық')),
]
told.add('Отбасымен серіктестік')       # told in the words of the parents' section, at the tea room
assert told == {t for _, t, _ in VALUES + CLUBS + SUPPORT}, 'the tour misses: ' + ', '.join({t for _, t, _ in VALUES + CLUBS + SUPPORT} - told)
with open(os.path.join(OUT, 'js', 'tour.js'), encoding='utf8') as f:
    assert re.findall(r"\{ id: '(\w+)', ch: '(\w+)'", f.read()) == [t[:2] for t in TOUR], 'TOUR and STOPS in js/tour.js differ'
assert [c for c, *_ in CHAPTERS] == list(dict.fromkeys(t[1] for t in TOUR))
first = {ch: next(id for id, c, *_ in TOUR if c == ch) for ch, *_ in CHAPTERS}
last = {ch: id for id, ch, *_ in TOUR}
def onward(ch):     # at the end of a subject: the next one, or back to the gallery
    n = [c for c, *_ in CHAPTERS].index(ch) + 1
    following = f'<a class="btn btn-primary" href="#{first[CHAPTERS[n][0]]}">{icon(CHAPTERS[n][1])} {CHAPTERS[n][2]}</a>' if n < len(CHAPTERS) else f'<a class="btn btn-primary" href="admission.html">Қабылдау туралы {icon("arrow-right")}</a>'
    return f'\n    <p class="stop-links only-live">{following}<a class="btn btn-light" href="#start">{icon("layout-grid")} Галерея</a></p>'
tour_body = f'''<section class="campus walk tour-stage" aria-label="Лицейдің 3D көрінісі">
  <div id="campus-canvas"></div>
{TOUR_START}  <div class="tour-veil"></div>
</section>
<div class="walk-bar tour-bar-top">
  <a class="glass" href="index.html" aria-label="Басты бетке оралу">{icon("chevron-left")}<span>Басты бет</span></a>
  <p class="glass tour-now"><span id="tour-place" aria-live="polite">Лицей аумағы</span></p>
  <!--lang-->
</div>
<section class="stop" id="start">
  <div class="stop-card">
    <p class="stop-place" hidden>Лицей аумағы</p>
    <h1>Лицей өмірі</h1>
    <p>Не туралы білгіңіз келеді? Бөлімді таңдаңыз, камера сізді сол жерге апарады.</p>
    <p class="no-webgl-msg">Сіздің браузеріңіз 3D көріністі қолдамайды, бірақ саяхаттың мәтінін осы жерден оқи аласыз.</p>
    <ul class="tour-grid">
''' + ''.join(f'      <li><a class="glass" href="#{first[ch]}">{icon(ic)}<span><b>{name}</b>{about}</span></a></li>\n' for ch, ic, name, about in CHAPTERS) + f'''    </ul>
    <p class="stop-links"><a class="btn btn-light" href="walk.html">{icon("footprints")} Өзім жүріп көремін</a><a class="btn btn-light" href="admission.html">Қабылдау туралы {icon("arrow-right")}</a></p>
  </div>
</section>
''' + ''.join(f'''<section class="stop{" right" if i % 2 else ""}" id="{id}">
  <div class="stop-card glass">
    <p class="stop-place">{icon(ic)}{where}</p>
    {card}{onward(ch) if last[ch] == id else ""}
  </div>
</section>
''' for i, (id, ch, ic, where, card) in enumerate(TOUR)) + f'''<div class="tour-dock glass" role="group" aria-label="Саяхатты басқару">
  <a href="#start">{icon("layout-grid")}<span>Галерея</span></a>
  <button type="button" id="tour-prev" aria-label="Алдыңғы аялдама">{icon("chevron-up")}</button>
  <button type="button" id="tour-play" aria-pressed="false" aria-label="Өзі жүрсін"><span class="off">{icon("play")}</span><span class="on">{icon("pause")}</span></button>
  <button type="button" id="tour-next" aria-label="Келесі аялдама">{icon("chevron-down")}</button>
  <span class="tour-bar" aria-hidden="true"><i></i></span>
</div>
'''
write('tour.html', tour_body, 'Лицей өмірі — Қостанай Білім-Инновация лицейі',
      'Лицейдің 3D галереясы: тарихы, оқу, олимпиада, тамақтану, үйірмелер, спорт, жатақхана және қолдау. Керек бөлімді таңдап, ішін аралаңыз.', app='app tour',
      scripts=''.join(f'<script src="{s}"></script>\n' for s in ['js/device.js', 'vendor/three.min.js', 'vendor/OrbitControls.js', *(f'js/{n}.js' for n in ['floors', 'room-names', 'dormitory', 'neighbours', 'student', 'surfaces', 'trees', 'interior', 'vehicles', 'walk-look', 'room-art', 'room-looks', 'letters', 'i18n', 'campus', 'main', 'tour-path', 'tour'])]))

# ---------------------------------------------------------------- about: a shelf of booklets, one for each section (js/shelf.js)
def drawing(body): return f'<svg viewBox="0 0 300 398" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{body}</svg>'
def photo(src): return f'<img src="images/{src}" alt="" loading="lazy" draggable="false">'
staff_now = next(iter(STAFF))
leaders, subjects = STAFF[staff_now]
faces = ''.join(photo(f'{photo_dir(staff_now)}/small/{img}.jpg'.removeprefix('images/')) for _, people in subjects for img, *_ in people[:1])
BOOKS = [    # (address, name, colours: cover, letters, spine, inside; cover, photo inside the cover, text, facts, contents)
    ('#mission', 'Біз кімбіз', '#ecebe6 #141414 #cfccc4 #ea580c', '<span class="round">' + photo('gallery/school.jpg') + '</span>', 'gallery/teachers-day.jpg',
     'Миссиямыз — сапалы білім, көптілділік, олимпиадалық қозғалыс және құндылыққа негізделген тәрбие арқылы жан-жақты дамыған тұлға қалыптастыру.',
     [('1994', 'ашылған жылы'), ('4', 'оқу тілі')], ['Миссия', 'Тегін оқу', 'Жатақхана', 'Лицейлер желісі']),
    ('#values', 'Құндылықтар', '#f5d731 #141414 #d6b91b #141414', drawing('<g fill="#141414"><circle cx="82" cy="164" r="48"/><path d="M170 116h96v96h-96zM34 326l48-96 48 96zM170 278a48 48 0 0 1 96 0zM170 326a48 48 0 0 1 96 0zM34 344h96v24H34zM170 344h96v24h-96z"/></g>'), '',
     'Лицейдегі білім беру негізделген алты құндылық', [(len(VALUES), 'құндылық')], [v for _, v, _ in VALUES]),
    ('#history', 'Тарих', '#1f4a3a #efe6d4 #163629 #efe6d4', '<span class="year">19<br>94</span>', '',
     '1994 жылғы алғашқы 90 орыннан бүгінгі күнге дейін', [('90', 'алғашқы орын'), ('1103', 'түлек, 1998–2019')], [f'{y} · {name}' if y != 'Бүгін' else y for _, _, y, name, *_ in HISTORY]),
    ('tour.html', '3D саяхат', '#141414 #d7ff3a #000000 #d7ff3a', drawing('<g fill="none" stroke="#d7ff3a" stroke-width="3" stroke-linejoin="round"><path d="M30 236l84-48 156 90-84 48zM30 236v76l156 90v-76M270 278v76l-84 48M30 262l156 90 84-48M30 287l156 90 84-48M69 258v76M108 281v76M147 303v76M214 310v76M242 294v76"/><path d="M114 188v-34l60 35v34M114 154l-34 20v34"/></g>'), 'views/overview.jpg',
     'Лицейдің 3D галереясы: тарихы, оқу, олимпиада, тамақтану, үйірмелер, спорт, жатақхана және қолдау. Керек бөлімді таңдап, ішін аралаңыз.',
     [(len(CHAPTERS), 'бөлім'), (len(TOUR), 'аялдама')], [name for _, _, name, _ in CHAPTERS][:7]),
    ('study.html', 'Оқу үдерісі', '#8fd0f5 #141414 #6fb4dc #141414', drawing('<circle cx="150" cy="248" r="112" fill="#fff"/><g fill="none" stroke="#141414" stroke-width="12" stroke-linecap="round"><circle cx="150" cy="248" r="112"/><path d="M150 176v72l50 32M150 154v2M150 340v2M56 248h2M242 248h2"/></g>'), 'views/school.jpg',
     'Сабақтар, кешкі дайындық және олимпиадалар.', [('9', 'сабақ күніне'), ('4', 'оқу тілі')], ['Күн тәртібі', 'Кешкі дайындық', 'Олимпиадалар']),
    ('achievements.html', 'Жетістіктер', '#7a1734 #ffffff #5c0f26 #f5c542', drawing('<path d="M92 90h52l34 118h-52zM208 90h-52l-34 118h52z" fill="#fff" fill-opacity=".9"/><circle cx="150" cy="276" r="86" fill="#f5c542"/><circle cx="150" cy="276" r="66" fill="none" stroke="#7a1734" stroke-width="5"/><path d="M150 230l14 31 34 4-25 23 7 34-30-17-30 17 7-34-25-23 34-4z" fill="#7a1734"/>'), 'gallery/olympiad-winners.jpg',
     'Оқушыларымыздың олимпиадалардағы медальдары мен ұстаздарымыздың марапаттары. Әр жолда дереккөзі көрсетілген.',
     [(sum(len(won) for _, people in MEDALS for *_, won in people), 'дереккөзі бар медаль')], [*(t for t, _ in MEDALS), '«Үздік педагог — 2026»']),
    ('life.html', 'Мектеп өмірі', '#f0491f #ffffff #c23612 #141414', drawing('<circle cx="176" cy="268" r="150" fill="#fff"/><g fill="none" stroke="#f0491f" stroke-width="9"><path d="M176 268C150 200 90 170 34 218M176 268c-46-34-108-20-128 60M176 268c72-14 100-74 68-134M176 268c30-50 16-116-36-146M176 268c-46 56-32 118 14 150M176 268c-14 62 34 106 88 100"/></g>'), 'gallery/football.jpg',
     'Лицей оқушыға қажеттінің бәрін береді: үйірмелер, спорт және күндіз-түні қолдау.',
     [(len(CLUBS) - 1, 'үйірме мен секция'), ('6', 'рет тамақ күніне')], [name for _, name, _ in CLUBS if name != OLYMPIAD_CLUB] + ['Жатақхана']),
    ('#uniform', 'Мектеп формасы', '#d1dbea #141414 #1f2a55 #1f2a55', '<span class="figure">' + photo('uniform/bomber.webp') + '</span>', 'uniform/pupil.webp',
     'Лицей оқушысы сыдырмалы қою көк бомбер мен қара шалбар киеді.', [], ['Қою көк бомбер', 'Екі ақ жолақ', 'Лицей логотипі', 'Қара шалбар']),
    ('teachers.html', 'Ұстаздар', '#1d4fd6 #ffffff #153ba3 #f5d731', f'<span class="faces">{faces}</span>', 'gallery/staff.jpg',
     VALUES[0][2], [(len(leaders) + sum(len(p) for _, p in subjects), 'педагог'), ('8 жыл', 'орташа еңбек өтілі')], ['Лицей басшылығы', *(name for name, _ in subjects[:5])]),
    ('#alumni', 'Түлектер', '#9fe0b8 #141414 #7cc498 #141414', drawing('<g><path d="M150 96l118 44-118 44-118-44z" fill="#141414"/><path d="M86 168v34c36 24 92 24 128 0v-34l-64 24z" fill="#141414"/><path d="M252 146v58" stroke="#141414" stroke-width="7"/><circle cx="252" cy="210" r="9" fill="#141414"/></g><g transform="translate(18 148) rotate(-7 150 150)"><path d="M150 96l118 44-118 44-118-44z" fill="#fff"/><path d="M86 168v34c36 24 92 24 128 0v-34l-64 24z" fill="#fff"/><path d="M252 146v58" stroke="#fff" stroke-width="7"/><circle cx="252" cy="210" r="9" fill="#fff"/></g>'), '',
     'Түлектер сынып бөлмелерін жөндеуге, олимпиада бөлмелері мен футбол алаңына көмектеседі.', [('1103', 'түлек, 1998–2019')], ['«Qostanay Alumni» қауымдастығы']),
    ('gallery.html', 'Галерея', '#c9b8ee #141414 #a995d8 #141414', '<span class="prints">' + ''.join(photo(f'gallery/{f}.jpg') for f in ('teachers-day', 'olympiad-winners', 'medals')) + '</span>', 'gallery/medals.jpg',
     'Лицей өмірінен суреттер: жеңістер, мерекелер және күнделікті сәттер.', [(len(GALLERY), 'сурет')], ['Лицейдің басты кіреберісі', 'Оқушыларымыздың медальдары', 'Мұғалімдер күні', 'Лицей басшылығы']),
    ('contacts.html', 'Байланыс', '#ec3d8c #ffffff #bf2a6c #ffe066', drawing('<g fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="12"><path d="M-10 330L310 214M60 120l70 290M-10 232l320 120M232 110l-34 300"/></g><path d="M150 356c-52-66-76-98-76-136a76 76 0 0 1 152 0c0 38-24 70-76 136z" fill="#fff"/><circle cx="150" cy="220" r="30" fill="#ec3d8c"/>'), 'gallery/school.jpg',
     'Сұрағыңыз болса — хабарласыңыз, біз әрқашан жауап беруге дайынбыз.', [('09:00–18:00', 'дүйсенбі–жұма')], ['Мекенжай', 'Телефон', 'Жұмыс уақыты', 'Instagram', 'EduPage']),
]
def book(href, name, colours, cover, inside, text, facts, contents):
    bg, ink, spine, end = colours.split()
    return f'''    <li style="--bg:{bg};--on:{ink};--spine:{spine};--end:{end}"><a class="book" href="{href}" draggable="false">
      <span class="face back"></span><span class="face spine"></span><span class="face edge"></span><span class="face edge-top"></span><span class="face edge-low"></span>
      <span class="face leaf" aria-hidden="true"><b>{name}</b>{''.join(f"<span>{c}</span>" for c in contents)}</span>
      <span class="face front"><span class="inside">{photo(inside) if inside else ""}</span><span class="cover">{cover}<b>{name}</b></span></span></a>
      <div class="book-text" hidden><h2>{name}</h2><p>{text}</p>{"<dl>" + "".join(f"<div><dt>{what}</dt><dd>{n}</dd></div>" for n, what in facts) + "</dl>" if facts else ""}<a class="ink-btn" href="{href}">Толығырақ {icon("arrow-right")}</a></div></li>
'''
about_body = f'''<section class="shelf">
  <div class="shelf-head">
    <h1><span>Лицей туралы бәрі</span> <span>бір <i class="mini" aria-hidden="true"><i></i></i> сөреде.</span></h1>
    <p>Әр бөлімге бір кітапша: керегін ашыңыз.</p>
    <button type="button" class="ink-btn" id="shelf-row" aria-pressed="false" hidden><span class="off">Қатарға жинау</span><span class="on">Айналдыру</span></button>
  </div>
  <ul class="shelf-books">
{''.join(book(*b) for b in BOOKS)}  </ul>
</section>
<dialog class="reader" id="reader" aria-label="Кітапша">
  <div class="reader-book" aria-hidden="true"></div>
  <div class="reader-text"></div>
  <button type="button" class="reader-close" aria-label="Жабу">{icon("x")}</button>
  <div class="reader-nav"><button type="button" data-step="-1" aria-label="Алдыңғы кітапша">{icon("chevron-left")}</button><button type="button" data-step="1" aria-label="Келесі кітапша">{icon("chevron-right")}</button></div>
</dialog>
''' + about_text
write('about.html', about_body, 'Лицей туралы — Қостанай Білім-Инновация лицейі',
      'Қостанай Білім-Инновация лицейінің миссиясы, құндылықтары және тарихы.', scripts='<script src="js/device.js"></script>\n<script src="js/shelf.js"></script>\n')

# ---------------------------------------------------------------- contacts
contacts_body = page_hero('Байланыс', 'Сұрағыңыз болса — хабарласыңыз, біз әрқашан жауап беруге дайынбыз.', 'Байланыс') + f'''
<section class="section">
  <div class="container split" style="align-items:stretch">
    <div>
      <ul class="contact-list">
        <li><span class="icon">{icon("map-pin")}</span><div><b>Мекенжай</b><a href="{GIS}" target="_blank" rel="noopener">{ADDRESS}</a></div></li>
        <li><span class="icon">{icon("phone")}</span><div><b>Телефон</b><a href="{PHONE_HREF}">{PHONE}</a><br><a href="tel:{PHONE_CITY.replace(" ", "")}">{PHONE_CITY}</a></div></li>
        <li><span class="icon">{icon("clock")}</span><div><b>Жұмыс уақыты</b>Дүйсенбі–жұма: 09:00–18:00</div></li>
        <li><span class="icon">{icon("camera")}</span><div><b>Instagram</b><a href="{INSTA}" target="_blank" rel="noopener">@bil.qostanay</a></div></li>
        <li><span class="icon">{icon("graduation-cap")}</span><div><b>Оқушылар мен ата-аналарға</b><a href="https://kostanaybilim.edupage.org/" target="_blank" rel="noopener">EduPage</a></div></li>
      </ul>
      <p style="margin-top:28px"><a class="btn btn-primary" href="{GIS}" target="_blank" rel="noopener">2ГИС картасында ашу</a></p>
    </div>
    <div class="map-card">
      <img src="images/gallery/school.jpg" alt="Лицейдің басты кіреберісі" style="width:100%;height:100%;object-fit:cover">
    </div>
  </div>
</section>
'''
write('contacts.html', contacts_body, 'Байланыс — Қостанай Білім-Инновация лицейі',
      'Қостанай Білім-Инновация лицейінің мекенжайы, телефоны және жұмыс уақыты.')
assert not missing, 'add to tools/translations.py:\n' + '\n'.join(missing)
print('ok')
