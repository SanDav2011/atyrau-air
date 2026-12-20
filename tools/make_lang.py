"""kk-беттерден ru/ және en/ көшірмелерін жасау (және kk-беттерге ауыстырғыш пен hreflang қосу).
Қолдану: python tools/make_lang.py            (барлық тілдер, BUILT тізіміндегі беттер)
Сөздік: tools/i18n/<тіл>.json = {"common": {kk: аударма}, "<бет>": {kk: аударма}}.
Қазақша бет өзгермейді, тек <!-- lang --> және <!-- hreflang --> белгілері арасы жаңартылады."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from city_rules import city_rules
SITE = "https://sandav2011.github.io/atyrau-air/"
LANGS = ["ru", "en"]
CITY_PAGES = ["atyrau", "almaty", "astana", "aktobe", "aktau", "oral", "shymkent", "karaganda", "pavlodar", "oskemen", "semey", "kostanay", "taraz", "taldykorgan", "kyzylorda", "kokshetau", "turkistan", "zhezkazgan", "petropavl"]  # қала беттері: ортақ сөздік "city" (+ беттің өз сөздігі)
BUILT = ["about", "ai", "index", "karta", "gazdar"] + CITY_PAGES  # аударылған беттер; жаңасын осында қос
LABEL = {"kk": "KK", "ru": "RU", "en": "EN"}
LOCALE = {"ru": "ru_RU", "en": "en_US"}
KK_LETTERS = re.compile("[ӘәҒғҚқҢңӨөҰұҮүҺһІі]")
CYRILLIC = re.compile("[А-Яа-яЁё]")
ALLOWED_KK = ["ҚР ДСМ", "Қазақша", "Русский", "['Атырау']", "|| 'Атырау'"]
ALLOWED_RU = ["Сасық сай"]
# код жолдары: атау кілттері (аударылмайды)
IGNORE_LINE = re.compile(r"^\s*const (DN|SN) = |^\s*'[^']+': \{ href: '|row: \d+,\s+name:|test\(name\)|населенный пункт|\.replace\(/\^\(с|=== 'Атырау' \? ''|ownerOf|includes\(first\)|first === '")

# орыс нұсқасында қала атаулары қазақша қалады (Роман, 2026-10-24)
CITIES_KK = ["Ақтөбе", "Ақтау", "Қарағанды", "Өскемен", "Қостанай", "Талдықорған", "Қызылорда", "Көкшетау", "Түркістан", "Жезқазған"]
LANG_CSS = ("/* lang */ nav details.lang { position: relative; margin-left: 4px; } "
            "nav details.lang summary { list-style: none; cursor: pointer; color: #fff; font-weight: 700; font-size: 14px; min-height: 44px; "
            "display: inline-flex; align-items: center; gap: 4px; padding: 0 8px; border-radius: 10px; user-select: none; } "
            "nav details.lang summary::-webkit-details-marker { display: none; } "
            "nav details.lang summary::after { content: '▾'; font-size: 12px; } "
            "nav details.lang .menu { position: absolute; right: 0; top: 100%; z-index: 20; min-width: 130px; background: #fff; border-radius: 12px; "
            "box-shadow: 0 8px 30px rgba(0,40,90,.3); padding: 6px; display: grid; } "
            "nav details.lang .menu a { color: #10233f !important; padding: 0 12px !important; font-size: 15px !important; min-height: 44px; border-radius: 8px; "
            "display: flex !important; align-items: center; text-decoration: none; } "
            "nav details.lang .menu a::after { display: none !important; } "
            "nav details.lang .menu a:hover { background: #e8f1fb; } "
            "@media (max-width: 420px) { nav details.lang { margin-left: 0; } nav details.lang summary { padding: 0 3px; } } "
            "nav details.lang .menu a.cur { font-weight: 800; } /* /lang */")
NAME = {"kk": "Қазақша", "ru": "Русский", "en": "English"}


def page_url(frm, to, page):
    """frm тілі бетінен to тіліндегі бетке қатысты сілтеме."""
    prefix = "" if frm == "kk" else "../"
    base = "" if to == "kk" else to + "/"
    f = "" if page == "index" else page + ".html"
    return (prefix + base + f) or "./"


def strip_marked(html, name):
    return re.sub(r"[ \t]*<!-- %s -->.*?<!-- /%s -->\n?" % (name, name), "", html, flags=re.S)


def add_lang_blocks(html, page, cur):
    """hreflang және тіл ауыстырғышты қосу (қайталап орындауға болады)."""
    html = strip_marked(html, "hreflang")
    html = strip_marked(html, "lang")
    html = re.sub(r"/\* lang \*/.*?/\* /lang \*/ ?\n?", "", html, flags=re.S)
    html = re.sub(r"\n{2,}</style>", "\n</style>", html)  # алдыңғы іске қосудан қалған бос жолдар
    hl = "<!-- hreflang -->\n"
    for lg in ["kk"] + LANGS:
        hl += '<link rel="alternate" hreflang="%s" href="%s">\n' % (
            lg, SITE + ("" if lg == "kk" else lg + "/") + ("" if page == "index" else page + ".html"))
    hl += '<link rel="alternate" hreflang="x-default" href="%s">\n<!-- /hreflang -->\n' % (
        SITE + ("" if page == "index" else page + ".html"))
    html = re.sub(r'(<link rel="canonical"[^>]*>\n)', lambda m: m.group(1) + hl, html, count=1)
    menu = "".join('<a href="%s" hreflang="%s"%s>%s</a>' % (
        page_url(cur, lg, page), lg, ' class="cur" aria-current="true"' if lg == cur else "", NAME[lg])
        for lg in ["kk"] + LANGS)
    det = ('<details class="lang"><summary aria-label="Language">%s</summary><div class="menu">%s</div></details>'
           '<script>document.addEventListener("click",function(e){document.querySelectorAll("details.lang[open]").forEach(function(d){if(!d.contains(e.target))d.open=false})})</script>') % (LABEL[cur], menu)
    html = html.replace("</nav>", "  <!-- lang -->%s<!-- /lang -->\n  </nav>" % det, 1)
    html = html.replace("</style>", LANG_CSS + "\n</style>", 1)
    return html


LD_TEXT = {
    "ru": ("{c} — данные о качестве воздуха", "Почасовые измерения постов Казгидромета ({c}) и данные о ветре Open-Meteo."),
    "en": ("{c} — air quality data", "Hourly air quality measurements from Kazhydromet stations in {c} and Open-Meteo wind data."),
}


def faq_node(html):
    """Беттегі көрінетін FAQ (<section id="faq">, h3 = сұрақ, p = жауап) -> schema.org FAQPage; жоқ болса None."""
    m = re.search(r'<section class="card" id="faq">(.*?)</section>', html, re.S)
    if not m:
        return None
    qa = re.findall(r'<h3>(.*?)</h3>\s*<p>(.*?)</p>', m.group(1), re.S)
    if not qa:
        return None
    return {"@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q.strip(), "acceptedAnswer": {"@type": "Answer", "text": " ".join(a.split())}} for q, a in qa]}


def localize_ld(ld_src, html, d, lang, page):
    """Қала бетінің JSON-LD-ін ru/en тіліне келтіреді: атау, сипаттама, қала аты, url — осы тілдің бетіне."""
    graph = json.loads(re.search(r"\{.*\}", ld_src, re.S).group(0))
    city = re.search(r"<h1>(.*?)</h1>", html).group(1)
    site = d.get("Қазақстан ауасы", "Қазақстан ауасы")
    url = "%s%s/%s.html" % (SITE, lang, page)
    for node in graph["@graph"]:
        if node["@type"] == "BreadcrumbList":
            a, b = node["itemListElement"]
            a["name"], a["item"] = site, "%s%s/" % (SITE, lang)
            b["name"], b["item"] = city, url
        elif node["@type"] == "Dataset":
            node["name"] = LD_TEXT[lang][0].format(c=city)
            node["description"] = LD_TEXT[lang][1].format(c=city)
            node["url"], node["inLanguage"] = url, lang
            for cr in node["creator"]:  # ауторлар тізімі; кілт словаря — фрагмент JSON-LD главной
                k = '"name": "%s"' % cr["name"]
                cr["name"] = d.get(k, k)[len('"name": "'):-1]
            node["spatialCoverage"]["name"] = city
            node["spatialCoverage"]["address"]["addressLocality"] = city
    graph["@graph"] = [n for n in graph["@graph"] if n["@type"] != "FAQPage"]
    faq = faq_node(html)  # html — аударылған бет: сұрақ-жауап сол тілде
    if faq:
        graph["@graph"].append(faq)
    body = json.dumps(graph, ensure_ascii=False, indent=1)
    return '<script type="application/ld+json">\n' + body + '\n</script>'


def build(page, lang):
    html = (ROOT / (page + ".html")).read_text(encoding="utf-8")
    tr = json.loads((ROOT / "tools" / "i18n" / (lang + ".json")).read_text(encoding="utf-8"))
    d = {**tr.get("common", {}), **(tr.get("city", {}) if page in CITY_PAGES else {}), **tr.get(page, {})}
    if page in CITY_PAGES and page != "atyrau":
        d.update(city_rules(page, html, lang))  # қалаға тән жолдар (tools/city_rules.py)
    # JSON-LD (@graph қала беті): сөздікпен жартылай аударылмауы үшін алып қойып, соңында тілге қарай қайта жинаймыз
    ld_m = re.search(r'<script type="application/ld\+json">\s*\{\s*"@context": "https://schema.org",\s*"@graph".*?</script>', html, re.S)
    if ld_m:
        ld_src = ld_m.group(0)
        html = html.replace(ld_src, "@@LDGRAPH@@", 1)
    keys = sorted(d, key=len, reverse=True)
    used = set()
    rx = re.compile("|".join(re.escape(k) for k in keys)) if keys else None

    def sub(m):
        used.add(m.group(0))
        return d[m.group(0)]
    if rx:
        html = rx.sub(sub, html)
    # Бет ішіндегі кілттер: тек осы беттің сөздігіндегілер ескіргенін білдіреді
    stale = [k for k in tr.get(page, {}) if k not in used]

    if ld_m:
        html = html.replace("@@LDGRAPH@@", localize_ld(ld_src, html, d, lang, page), 1)
    html = html.replace('<html lang="kk">', '<html lang="%s">' % lang)
    html = html.replace(SITE + "img/og/", SITE + "img/og/%s/" % lang)  # ru/en OG-суреттері (tools/og_images.py)
    html = html.replace('content="kk_KZ"', 'content="%s"' % LOCALE[lang])
    html = html.replace('"inLanguage": "kk"', '"inLanguage": "%s"' % lang)
    # canonical және og:url — осы тілдің бетіне
    html = re.sub(r'(<link rel="canonical" href=|<meta property="og:url" content=)"%s' % re.escape(SITE),
                  lambda m: '%s"%s%s/' % (m.group(1), SITE, lang), html)
    # ресурстар жолы: data/, img/, model.js т.б. — бір деңгей жоғары
    html = re.sub(r"""(['"])(data/|img/|sources[\w.]*\.json|manifest\.webmanifest|(?:model|scene|mol|share|app|sensors)\.js)""", r"\1../\2", html)
    html = re.sub(r'(<script src=")((?:model|scene|mol|share|app|sensors)\.js)', r"\1../\2", html)
    # JS ішіндегі бет сілтемелері (href: 'atyrau.html'): аударылмаған бет — қазақша түпнұсқаға
    html = re.sub(r"href: '(\w+)\.html'", lambda m: m.group(0) if m.group(1) in BUILT else "href: '../%s.html'" % m.group(1), html)

    # ішкі сілтемелер: аударылған бет — сол жерде, әйтпесе қазақша түпнұсқаға
    def fix_href(m):
        h = m.group(2)
        if re.match(r"^(https?:|mailto:|#|\.\./)", h):
            return m.group(0)
        pg = "index" if h in ("./", "") else re.sub(r"\.html.*$", "", h)
        if pg in BUILT or (pg == "index" and "index" in BUILT):
            return m.group(0)
        return m.group(1) + ("../" if h == "./" else "../" + h) + m.group(3)
    html = re.sub(r'(<a\b[^>]*?\bhref=")([^"]*)(")', fix_href, html)

    html = add_lang_blocks(html, page, lang)
    out = ROOT / lang
    out.mkdir(exist_ok=True)
    (out / (page + ".html")).write_text(html, encoding="utf-8")

    # Қалған қазақ әріптері (ресми белгілеуден басқа) — аударылмаған жолдар
    left = []
    nocomm = re.sub(r"<!--.*?-->|/\*.*?\*/", "", html, flags=re.S)  # түсіндірмелер аударылмайды
    for ln in nocomm.splitlines():
        if IGNORE_LINE.search(ln):
            continue
        t = re.sub(r"(^|\s)//.*$", "", ln)
        for a in ALLOWED_KK + (CITIES_KK + ALLOWED_RU if lang == "ru" else []):
            t = t.replace(a, "")
        if KK_LETTERS.search(t) or (lang == "en" and CYRILLIC.search(t)):
            left.append(ln.strip()[:160])
    return stale, left


def run():
    """Барлық ru/en беттерін жасайды, kk-беттерге ауыстырғыш пен hreflang қосады; аударылмаған жол болса True."""
    bad = False
    for page in BUILT:
        src = ROOT / (page + ".html")
        src.write_text(add_lang_blocks(src.read_text(encoding="utf-8"), page, "kk"), encoding="utf-8")
        for lang in LANGS:
            stale, left = build(page, lang)
            print("%s/%s.html: жасалды" % (lang, page))
            for k in stale:
                print("  ЕСКІРГЕН кілт:", k[:80])
            for ln in left:
                bad = True
                print("  АУДАРЫЛМАҒАН:", ln)
    return bad


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(1 if run() else 0)


if __name__ == "__main__":
    main()
