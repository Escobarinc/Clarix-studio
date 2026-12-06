#!/usr/bin/env python3
"""Builds CLARIX subpages (new design) from the original clarix.cz HTML in ./cx."""
import re, os, sys, html, subprocess, collections
from bs4 import BeautifulSoup, NavigableString
import charts, json
import sluzby_page, crm_page

SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cx')
OUT = sys.argv[1]
E = html.escape

NAV = [('sluzby.html', 'Služby'), ('all-in-one.html', 'All in one'), ('business-growth.html', 'Business Growth'), ('lead-generation.html', 'Lead generation'),
       ('reklamni-kampane.html', 'Reklamní kampaně'), ('weby-nove-generace.html', 'Weby nové generace'),
       ('pripadove-studie.html', 'Projekty a reference'), ('o-nas.html', 'O nás')]

SKIP = {'script', 'style', 'svg', 'nav', 'footer', 'noscript', 'canvas', 'input', 'select', 'textarea', 'template', 'button', 'label', 'option', 'br', 'hr', 'iframe'}
BLOCK = {'div', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'section', 'article', 'img', 'details', 'table', 'figure',
         'form', 'blockquote', 'header', 'aside', 'main', 'picture', 'dl', 'dt', 'dd', 'summary'}
need_imgs = set()


def txt(e):
    s = re.sub(r'\s+', ' ', e.get_text(' ')).strip()
    s = re.sub(r'\s+([.,;:!?)])', r'\1', s)
    s = re.sub(r'([(„])\s+', r'\1', s)
    return s


def img(src):
    src = src.split('?')[0]
    rel = re.sub(r'^(\./)?images/', '', src)
    local = 'img/' + (os.path.basename(rel) if rel.startswith('krabice/') else rel)
    need_imgs.add((rel, local))
    return local


def href(h, text=''):
    h = h or '#kontakt'
    if 'Lead Generation' in text or 'Lead generation' in text:
        if 'business-growth' in h: h = 'lead-generation.html'
    h = re.sub(r'^https?://(www\.)?clarix\.cz/', '', h)
    if h.startswith(('tel:', 'mailto:', 'http')): return h
    if '#' in h:
        page, frag = h.split('#', 1)
        if frag in ('start-project', 'zadani', 'kontakt', 'business-growth-formy') and frag != 'business-growth-formy':
            return (page or '') + '#kontakt'
        return h
    return h


def is_leaf(e):
    return not any(getattr(c, 'name', None) in BLOCK or getattr(c, 'name', None) == 'a' for c in e.descendants)


def kids(e):
    out = []
    for c in e.children:
        if isinstance(c, NavigableString): continue
        if c.name in SKIP and c.name != 'form': continue
        cls = ' '.join(c.get('class', []))
        if 'sr-only' in cls or c.get('hidden') is not None: continue
        out.append(c)
    return out


def sig(e):
    c = e.get('class', [])
    return (e.name, c[0] if c else '')


def parse(e):
    """element -> list of nodes"""
    nodes = []
    ks = kids(e)
    # similar siblings -> group
    counts = collections.Counter(sig(k) for k in ks if k.name in ('div', 'article', 'li', 'a', 'section', 'figure', 'span') and txt(k))
    gsig = None
    if counts:
        s, c = counts.most_common(1)[0]
        if c >= 2 and c >= len([k for k in ks if txt(k) or k.name == 'img']) * .5:
            sample = [k for k in ks if sig(k) == s]
            if not all(is_leaf(k) and len(txt(k)) > 70 for k in sample):
                gsig = s
    cur = None
    for k in ks:
        if gsig and sig(k) == gsig and txt(k):
            item = one(k, as_item=True)
            if cur is None:
                cur = {'t': 'group', 'items': []}; nodes.append(cur)
            cur['items'].append(item)
            continue
        cur = None
        nodes.extend(one(k))
    flat = []
    for n in nodes:
        if n['t'] == 'group' and all(len(it) == 1 and it[0]['t'] == 'qa' for it in n['items']): flat.extend(it[0] for it in n['items'])
        else: flat.append(n)
    return periodic(flat)


def one(k, as_item=False):
    n = k.name
    if n == 'form':
        return [{'t': 'form'}]
    if re.match(r'h[1-6]$', n):
        t = txt(k); return [{'t': 'h', 'l': int(n[1]), 'x': t}] if t else []
    if n == 'img':
        s = k.get('src', '')
        if not s or s.startswith('data:') or 'logo' in s: return []
        return [{'t': 'img', 'src': img(s), 'alt': k.get('alt', '')}]
    if n == 'details':
        sm = k.find('summary'); q = re.sub(r'\s*[+＋]\s*$', '', txt(sm)) if sm else ''
        if sm: sm.extract()
        return [{'t': 'qa', 'q': q, 'a': txt(k)}]
    if n == 'table':
        rows = [[txt(c) for c in tr.find_all(['th', 'td'])] for tr in k.find_all('tr')]
        return [{'t': 'table', 'rows': rows}]
    if n in ('ul', 'ol'):
        lis = k.find_all('li', recursive=False)
        if lis and all(is_leaf(li) for li in lis):
            return [{'t': 'ul', 'items': [txt(li) for li in lis if txt(li)]}]
    if n == 'p':
        res = []
        t = txt(k)
        if t: res.append({'t': 'p', 'x': t})
        for i in k.find_all('img'): res.extend(one(i))
        return res
    if n == 'a' and is_leaf(k):
        t = txt(k)
        return [{'t': 'a', 'x': t, 'href': href(k.get('href'), t)}] if t else []
    if is_leaf(k) and n != 'a':
        t = txt(k)
        if not t: return []
        ek = [c for c in k.children if not isinstance(c, NavigableString) and c.name not in ('br', 'svg', 'i') and txt(c)]
        direct = ''.join(c for c in k.children if isinstance(c, NavigableString)).strip()
        if len(ek) >= 2 and not direct and n in ('div', 'li', 'article', 'span', 'figure', 'dl'):
            res = []
            for c in ek: res.extend(one(c))
            return res
        return [{'t': 't', 'tag': n, 'cls': ' '.join(k.get('class', [])), 'x': t}]
    inner = parse(k)
    if n == 'a':
        for nd in inner:
            if nd['t'] == 'a': break
        else:
            inner.append({'t': 'a', 'x': 'Více', 'href': href(k.get('href'), txt(k)), 'auto': True})
    return inner


def periodic(nodes):
    """runs of leaf lines with a repeating tag pattern -> group"""
    out, i = [], 0
    while i < len(nodes):
        j = i
        while j < len(nodes) and nodes[j]['t'] in ('t',): j += 1
        run = nodes[i:j]
        done = False
        if len(run) >= 4:
            tags = [r['tag'] for r in run]
            for p in (2, 3, 4):
                if len(run) % p == 0 and len(run) // p >= 2 and all(tags[x] == tags[x % p] for x in range(len(run))) and len(set(tags[:p])) > 1:
                    out.append({'t': 'group', 'items': [run[x:x + p] for x in range(0, len(run), p)]})
                    done = True; break
        if done: i = j
        elif j > i: out.extend(run); i = j
        else: out.append(nodes[i]); i += 1
    return out


# ---------------------------------------------------------------- render
NUM = re.compile(r'^(?!0\d$)[≈~]?\s?\d[\d\s.,]*\s?(%|Kč|mil\. Kč|leadů|kontaktů|/ 5)?$')
KICK = re.compile(r'kicker|eyebrow|smallcap|label|index|num|pis|step|tag|pill|badge|mark|caption-k')


def is_kick(n):
    if n['t'] != 't': return False
    x = n['x']
    if len(x) > 64: return False
    if KICK.search(n.get('cls', '')): return True
    if re.match(r'^\d{2}(\s*/.*)?$', x) or re.match(r'^[A-D]$', x): return True
    letters = [c for c in x if c.isalpha()]
    return len(letters) > 3 and sum(c.isupper() for c in letters) / len(letters) > .8


def r_t(n, dark=False):
    x = E(n['x'])
    if NUM.match(n['x']): return f'<strong class="stat">{x}</strong>'
    if is_kick(n): return f'<span class="kick">{x}</span>'
    if n['tag'] in ('strong', 'b', 'dt') : return f'<strong class="tt">{x}</strong>'
    if n['tag'] in ('small', 'em', 'figcaption') or 'note' in n.get('cls', '') or 'caption' in n.get('cls', ''): return f'<span class="sm">{x}</span>'
    if 'verdikt' in n.get('cls', '') or 'state' in n.get('cls', '') or 'out' in n.get('cls', ''): return f'<span class="verdict">{x}</span>'
    return f'<span class="tx">{x}</span>'


USED = set()


def alltext(n):
    if n['t'] == 'group': return '\n'.join(alltext(x) for it in n['items'] for x in it)
    if n['t'] == 'ul': return '\n'.join(n['items'])
    return n.get('x', '') or n.get('q', '')


def r_nodes(nodes, depth=0):
    o, i = [], 0
    while i < len(nodes):
        n = nodes[i]; t = n['t']
        if t == 'h':
            lv = min(max(n['l'], 3), 4) if depth else n['l']
            o.append(f'<h{lv} class="h{lv}x">{E(n["x"])}</h{lv}>')
            if n['x'] in charts.CHARTS:
                fn, stop = charts.CHARTS[n['x']]
                USED.add(n['x'])
                j = i + 1
                while j < len(nodes) and nodes[j]['t'] == 'p': o.append(f'<p>{E(nodes[j]["x"])}</p>'); j += 1
                tag = ''
                while j < len(nodes) and not re.search(stop, alltext(nodes[j]), re.M):
                    if nodes[j]['t'] == 't' and re.search(r'model|Modelov|Scénář|Hypotetick|období', nodes[j]['x']) and len(nodes[j]['x']) < 40 and not tag: tag = f'<span class="verdict">{E(nodes[j]["x"])}</span>'
                    j += 1
                o.append(tag + fn())
                i = j; continue
        elif t == 'p': o.append(f'<p>{E(n["x"])}</p>')
        elif t == 't': o.append(r_t(n))
        elif t == 'ul' and len(n['items']) >= 3 and all(re.match(r'^\d+ ?% ?\S', x) for x in n['items']):
            o.append(charts.bars([(re.sub(r'^\d+ ?% ?', '', x), int(re.match(r'\d+', x).group())) for x in n['items']]))
        elif t == 'ul': o.append('<ul class="ticks">' + ''.join(f'<li>{E(x)}</li>' for x in n['items']) + '</ul>')
        elif t == 'img': o.append(f'<figure class="fig"><img src="{n["src"]}" alt="{E(n["alt"])}" loading="lazy"></figure>')
        elif t == 'a':
            if not n.get('auto') or depth:
                cls = 'lnk' if depth else 'btn btn--dark btn--sm'
                o.append(f'<a class="{cls}" href="{E(n["href"])}"' + ('' if depth else ' data-b') + f'>{E(n["x"].rstrip("↗→↓ ").strip())}' + (' <i>↗</i>' if depth else '') + '</a>')
        elif t == 'qa':
            j = i; qs = []
            while j < len(nodes) and nodes[j]['t'] == 'qa': qs.append(nodes[j]); j += 1
            o.append('<div class="faq__list">' + ''.join(
                f'<div class="qa"><button class="qa__q">{E(q["q"])}<i class="qa__pl"></i></button><div class="qa__a"><p>{E(q["a"])}</p></div></div>' for q in qs) + '</div>')
            i = j; continue
        elif t == 'table':
            rows = n['rows']
            o.append('<div class="tblw"><table class="tbl">' + ''.join('<tr>' + ''.join(f'<{"th" if ri == 0 or ci == 0 else "td"}>{E(c)}</{"th" if ri == 0 or ci == 0 else "td"}>' for ci, c in enumerate(r)) + '</tr>' for ri, r in enumerate(rows)) + '</table></div>')
        elif t == 'group': o.append(r_group(n, depth))
        elif t == 'form': o.append('<!--FORM-->')
        i += 1
    return '\n'.join(o)


def flat_len(item):
    return sum(len(n.get('x', '')) + sum(len(x) for x in n.get('items', []) if isinstance(x, str)) for n in item)


def r_group(g, depth):
    items = [it for it in g['items'] if it]
    if not items: return ''
    # pills: every item a single short line
    if all(len(it) == 1 and it[0]['t'] == 't' and len(it[0]['x']) < 48 for it in items):
        return '<ul class="pills">' + ''.join(f'<li>{E(it[0]["x"])}</li>' for it in items) + '</ul>'
    if all(len(it) == 1 and it[0]['t'] == 'ul' for it in items):
        return ''.join(r_nodes(it, depth) for it in items)
    stat = sum(1 for it in items if any(n['t'] == 't' and NUM.match(n['x']) for n in it)) >= len(items) * .6
    small = all(flat_len(it) < 90 for it in items)
    if depth >= 1:
        cls = 'rows rows--stat' if stat else 'rows'
        return f'<div class="{cls}">' + ''.join(f'<div class="row">{r_nodes(it, depth + 1)}</div>' for it in items) + '</div>'
    n = len(items)
    cols = 2 if n in (2, 4) else 3 if n in (3, 5, 6, 9) else 4 if n in (7, 8) else 3
    if stat and small: cols = min(n, 4 if n % 4 == 0 or n > 4 else n)
    if small and not stat and n >= 5: cols = min(n, 5)
    hasimg = any(nd['t'] == 'img' for it in items for nd in it)
    if hasimg and n >= 3: cols = 2
    cls = 'cards cards--%d%s%s' % (cols, ' cards--stat' if stat else '', ' cards--sm' if small else '')
    out = []
    for k, it in enumerate(items):
        imgs = [nd for nd in it if nd['t'] == 'img']
        rest = [nd for nd in it if nd['t'] != 'img']
        im = f'<div class="card__img"><img src="{imgs[0]["src"]}" alt="{E(imgs[0]["alt"])}" loading="lazy"></div>' if imgs else ''
        out.append(f'<article class="card rv{" card--img" if imgs else ""}">{im}<div class="card__b">{r_nodes(rest, depth + 1)}</div></article>')
    return f'<div class="{cls}">' + ''.join(out) + '</div>'


def split_sections(nodes):
    """top-level node list -> list of {kick, title, body} split at every h2"""
    secs, cur = [], None
    pend = []
    for n in nodes:
        if n['t'] == 'h' and n['l'] <= 2:
            kick = None
            if pend and is_kick(pend[-1]): kick = pend.pop()['x']
            if cur is not None: cur['body'].extend(pend)
            elif pend: secs.append({'kick': None, 'title': None, 'body': pend})
            pend = []
            cur = {'kick': kick, 'title': n['x'], 'body': []}; secs.append(cur)
        else:
            pend.append(n)
            if cur is not None and not (n['t'] == 't' and is_kick(n)):
                cur['body'].extend(pend); pend = []
    if pend:
        if cur is not None: cur['body'].extend(pend)
        else: secs.append({'kick': None, 'title': None, 'body': pend})
    return secs


def panels(body):
    """kicker + h3 at top level starts a dark panel that runs to the next one"""
    out, cur = [], None
    i = 0
    while i < len(body):
        n = body[i]
        if is_kick(n) and i + 1 < len(body) and body[i + 1]['t'] == 'h' and body[i + 1]['l'] == 3:
            cur = []; out.append(('panel', cur))
        if cur is not None: cur.append(n)
        else:
            if not out or out[-1][0] != 'plain': out.append(('plain', []))
            out[-1][1].append(n)
        i += 1
    return out


def r_section(s, idx, sid=''):
    body = s['body']
    intro = []
    while body and body[0]['t'] == 'p' and len(intro) < 2:
        intro.append(body.pop(0))
    def qas(ns):
        r = []
        for n in ns:
            if n['t'] == 'qa': r.append(n)
            elif n['t'] == 'group':
                for it in n['items']: r.extend(qas(it))
        return r
    allq = qas(body)
    isfaq = len(allq) >= 3
    if isfaq: body = allq
    hasform = any(n['t'] == 'form' for n in body)
    if hasform or sid in ('kontakt', 'start-project', 'zadani'):
        return contact(s['title'], ' '.join(n['x'] for n in intro), s['kick'])
    parts = []
    for kind, ns in panels(body):
        h = r_nodes(ns)
        if not h.strip(): continue
        parts.append(f'<div class="panel rv">{h}</div>' if kind == 'panel' else f'<div class="flow">{h}</div>')
    kick = f'<p class="label sec__k">{E(s["kick"])}</p>' if s['kick'] else ''
    intro_h = ''.join(f'<p>{E(n["x"])}</p>' for n in intro)
    idattr = f' id="{sid}"' if sid else ''
    if isfaq:
        return f'<section class="faq sec--faq"{idattr}><div class="faq__left">{kick}<h3>{E(s["title"] or "Časté otázky")}</h3>{intro_h}</div><div>{"".join(parts)}</div></section>'
    return (f'<section class="sec"{idattr}><div class="sec__head">{kick}<h2 class="sec__t rv">{E(s["title"] or "")}</h2>'
            f'<div class="sec__intro rv">{intro_h}</div></div><div class="sec__body">{"".join(parts)}</div></section>')


def contact(title=None, lead=None, kick=None):
    title = title or 'Pojďme se bavit o vašem projektu.'
    lead = lead or 'Nezávazná konzultace. Odejdete s jasnou představou o řešení, časovém rámci a dalším postupu.'
    return f'''<section class="contact" id="kontakt">
  <canvas id="dots"></canvas>
  <div class="contact__in">
    <div class="contact__l">
      <p class="label">{E(kick or 'Kontakt')}</p>
      <h2>{E(title)}</h2>
      <p class="contact__lead">{E(lead)}</p>
      <div class="contact__direct"><a href="tel:+420606589032">+420 606 589 032</a><a href="mailto:info@clarix.cz">info@clarix.cz</a></div>
    </div>
    <form class="cform" id="cform" novalidate>
      <label><span>Jméno a příjmení *</span><input name="name" required autocomplete="name"></label>
      <label><span>Telefonní číslo *</span><input name="phone" type="tel" required autocomplete="tel"></label>
      <label><span>E-mail (volitelné)</span><input name="email" type="email" autocomplete="email"></label>
      <label><span>Firma nebo web (volitelné)</span><input name="company" autocomplete="organization"></label>
      <label class="cform__full"><span>Stručný popis projektu nebo situace</span><textarea name="msg" rows="4"></textarea></label>
      <button class="btn btn--light cform__full" type="submit" data-b>Odeslat nezávaznou poptávku</button>
      <p class="cform__note cform__full">Po odeslání se otevře váš e-mailový klient s připravenou zprávou. Odesláním poptávky neobjednáváte placenou službu. Podrobnosti najdete v <a href="zasady-ochrany-osobnich-udaju.html">Zásadách ochrany osobních údajů</a>.</p>
    </form>
  </div>
</section>'''


def shell(page, title, desc, body, pal='p1'):
    links = ''.join(f'<a class="nav__link{" is-cur" if h == page else ""}" href="{h}"><span>{t}</span><span>{t}</span></a>' for h, t in NAV)
    mlinks = ''.join(f'<a href="{h}">{t}</a>' for h, t in NAV)
    flinks = '<a href="index.html">Domů</a>' + ''.join(f'<a href="{h}">{t}</a>' for h, t in NAV) + '<a href="#kontakt">Kontakt</a>'
    return f'''<!DOCTYPE html>
<html lang="cs" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="icon" href="img/clarix-logo-tmave.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300..800&family=Roboto+Mono:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css?v=36">
<link rel="stylesheet" href="sub.css?v=36">
<script>document.documentElement.classList.replace('no-js','js')</script>
</head>
<body class="sub" data-pal="{pal}">
<nav class="nav" id="nav">
  <div class="nav__in">
    <a href="index.html" class="nav__brand" aria-label="CLARIX – domů">
      <img src="img/clarix-logo-tmave.png" alt="CLARIX" width="89" height="22">
      <span class="nav__tag">Developer studio<br>we know how</span>
    </a>
    <div class="nav__links">
      {links}
      <a class="btn btn--dark btn--sm" href="#kontakt" data-b>Nezávazná konzultace</a>
      <div class="lang" id="lang">
        <button class="nav__lang" id="langBtn" aria-haspopup="true" aria-expanded="false" aria-label="Jazyk / Language"><span id="langCur">Čeština</span> <svg viewBox="0 0 10 6"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>
        <div class="lang__menu" role="menu"><button role="menuitem" data-lang="cs">Čeština</button><button role="menuitem" data-lang="en">English</button></div>
      </div>
      <button class="nav__burger" id="burger" aria-label="Menu"><i></i><i></i></button>
    </div>
  </div>
</nav>
<div class="mmenu" id="mmenu">
  {mlinks}
  <a class="btn btn--dark" href="#kontakt" data-b>Nezávazná konzultace</a>
  <div class="mlang"><button data-lang="cs">CZ</button><button data-lang="en">EN</button></div>
</div>

<main id="top">
{body}
</main>

<footer class="foot">
  <div class="foot__top">
    <div class="foot__links">{flinks}</div>
    <div class="foot__soc"><a href="mailto:info@clarix.cz" aria-label="E-mail">@</a><a href="tel:+420606589032" aria-label="Telefon">☎</a></div>
  </div>
  <div class="foot__info">
    <div>© 2026 CLARIX<br>Developer Studio</div>
    <div>Q9-Dimensions s.r.o.<br>Nerudova 209/10, 118 00 Praha 1</div>
    <div>IČO 29648441<br>DIČ CZ29648441</div>
    <div>Městský soud v Praze<br>spisová značka C 450097</div>
    <div class="foot__legal"><a href="zasady-ochrany-osobnich-udaju.html">Ochrana osobních údajů</a><a href="mailto:info@clarix.cz">info@clarix.cz</a><a href="tel:+420606589032">+420 606 589 032</a></div>
  </div>
  <div class="foot__mark mark" aria-label="CLARIX — Studio">
    <h2 data-split>CLARIX</h2><span class="mark__dash"></span><h2 data-split>Studio</h2>
  </div>
</footer>

<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js"></script>
<script src="main.js?v=36"></script>
<script src="sub.js?v=36"></script>
<script src="i18n-pages.js?v=36"></script>
<script src="i18n-sluzby.js?v=36"></script>
<script src="i18n.js?v=36"></script>
</body>
</html>
'''


def hero(kick, title, leads, btns, extra='', image=None):
    b = ''.join(f'<a class="btn {"btn--light" if i == 0 else "btn--glass"}" href="{E(h)}" data-b>{E(t)}</a>' for i, (t, h) in enumerate(btns))
    im = f'<img class="ph__img" src="{image}" alt="">' if image else ''
    lead = ''.join(f'<p>{E(x)}</p>' for x in leads)
    return f'''<section class="ph">
  <div class="ph__top"><p class="label ph__k">{E(kick or '')}</p><h1 class="ph__t">{E(title)}</h1></div>
  <div class="ph__card" id="phCard">
    <canvas id="phGL"></canvas>{im}
    <div class="ph__in">
      <div class="ph__lead">{lead}</div>
      <div class="ph__ctas">{b}</div>
    </div>
    {f'<div class="ph__extra">{extra}</div>' if extra else ''}
  </div>
</section>'''


def load(name):
    d = BeautifulSoup(open(os.path.join(SRC, name + '.html'), encoding='utf-8').read(), 'html.parser')
    for e in d(['script', 'style', 'noscript', 'nav', 'footer', 'svg']): e.decompose()
    return d


def generic(name, pal, hero_img=None, cta_default=('Nezávazná konzultace', '#kontakt')):
    d = load(name)
    title = d.title.get_text().strip() if d.title else 'CLARIX'
    md = d.find('meta', attrs={'name': 'description'}); desc = md['content'] if md and md.get('content') else ''
    main = d.find('main') or d.body
    secs = main.find_all('section', recursive=True)
    top = [s for s in secs if not s.find_parent('section')]
    out = []
    hero_done = False
    idx = 0
    for s in top:
        nodes = parse(s)
        sid = s.get('id', '')
        if not hero_done and s.find('h1'):
            hero_done = True
            kick = next((n['x'] for n in nodes if n['t'] == 't' and is_kick(n)), '')
            h1 = next(n['x'] for n in nodes if n['t'] == 'h' and n['l'] == 1)
            after = nodes[[i for i, n in enumerate(nodes) if n['t'] == 'h' and n['l'] == 1][0] + 1:]
            leads, btns, rest = [], [], []
            for n in nodes:
                if n['t'] == 'img': hero_img = hero_img or n['src']
            flat = []
            for n in after:
                if n['t'] == 'group' and all(len(it) == 1 and it[0]['t'] == 'a' for it in n['items']): flat.extend(it[0] for it in n['items'])
                else: flat.append(n)
            wide = []
            for n in flat:
                if n['t'] == 'group' and any(x['t'] == 'h' for it in n['items'] for x in it): wide.append(n); continue
                if n['t'] == 'p' and not rest and len(leads) < 3 and not btns: leads.append(n['x'])
                elif n['t'] == 'a' and len(btns) < 2: btns.append((n['x'].rstrip('↗→↓ ').strip(), n['href']))
                elif n['t'] == 'img': hero_img = hero_img or n['src']
                elif n['t'] == 't' and n['x'] == kick: pass
                else: rest.append(n)
            if not btns: btns = [cta_default]
            # split rest: stuff before first h2 goes into hero card, the remainder becomes sections
            cut = next((i for i, n in enumerate(rest) if n['t'] == 'h' and n['l'] <= 2), len(rest))
            # keep a kicker that precedes the h2 with its section
            pre, post = rest[:cut], rest[cut:]
            if post and pre and is_kick(pre[-1]): post.insert(0, pre.pop())
            out.append(hero(kick, h1, leads, btns, r_nodes(pre, 1) if pre else '', hero_img))
            for g in wide:
                for it in g['items']:
                    for x in it:
                        if x['t'] == 'h': x['l'] = 3
                out.append('<section class="sec sec--wide"><div class="sec__body">' + r_group(g, 0) + '</div></section>')
            for sec in split_sections(post):
                idx += 1; out.append(r_section(sec, idx))
            continue
        for k, sec in enumerate(split_sections(nodes)):
            idx += 1
            out.append(r_section(sec, idx, sid if k == 0 else ''))
    body = '\n'.join(out)
    if 'id="kontakt"' not in body: body += '\n' + contact()
    # only one contact block
    first = body.find('<section class="contact"')
    second = body.find('<section class="contact"', first + 10)
    if second > 0: body = body[:second] + re.sub(r'<section class="contact".*?</section>', '', body[second:], flags=re.S)
    return shell(name + '.html', title, desc, body, pal)


def projects():
    d = load('pripadove-studie')
    main = d.find('main') or d.body
    h1 = txt(main.find('h1')); lead = txt(main.find('h1').find_next('p'))
    cats, cards = [], []
    for h2 in main.find_all('h2'):
        cat = txt(h2)
        if 'projekt' in cat.lower() and 'pojď' in cat.lower(): continue
        wrap = h2
        # walk forward through cases until next h2
        el = h2
        items = []
        for nx in h2.find_all_next(['h2', 'h3']):
            if nx.name == 'h2': break
            c = nx
            pi = nx.find_previous('img', src=re.compile('svetla'))
            im = pi.get('src') if pi else None
            p = nx.find_next('p')
            name = txt(nx); wip = 'Ve vývoji' in name; name = name.replace('Ve vývoji', '').strip()
            items.append((name, txt(p) if p else '', img(im) if im else None, wip))
        if items: cats.append((cat, items))
    if not cats: raise SystemExit('no projects parsed')
    total = sum(len(i) for _, i in cats)
    chips = f'<button class="chip is-on" data-f="all">Vše <b>{total}</b></button>' + ''.join(f'<button class="chip" data-f="c{k}">{E(c)} <b>{len(i)}</b></button>' for k, (c, i) in enumerate(cats))
    for k, (c, items) in enumerate(cats):
        for name, desc, im, wip in items:
            cards.append(f'''<article class="pcard rv" data-c="c{k}">
  <div class="pcard__img">{f'<img src="{im}" alt="{E(name)}" loading="lazy">' if im else ''}{'<span class="pcard__wip">Ve vývoji</span>' if wip else ''}</div>
  <p class="pcard__k">{E(c)}</p><h3>{E(name)}</h3><p>{E(desc)}</p>
</article>''')
    body = hero('Projekty a reference', h1, [lead], [('Nezávazná konzultace', '#kontakt'), ('Naše služby', 'sluzby.html')], f'<div class="rows rows--stat"><div class="row"><strong class="stat">{total}</strong><span class="tx">projektů</span></div><div class="row"><strong class="stat">{len(cats)}</strong><span class="tx">oblastí</span></div></div>')
    body += f'\n<section class="proj"><div class="proj__chips" id="chips">{chips}</div><div class="proj__grid" id="pgrid">{"".join(cards)}</div></section>\n' + contact('Chcete podobný projekt?', 'Popište nám, co potřebujete. Navrhneme řešení, časový rámec a další postup.')
    return shell('pripadove-studie.html', 'Projekty a reference · CLARIX', 'Úspěšné projekty a skutečné výsledky. CRM systémy, AI nástroje, aplikace a specializovaná řešení od CLARIX.', body, 'p3')


def weby():
    P = [('AI-ready architektura webu', 'Web stavíme tak, aby mu rozuměly nejen prohlížeče, ale i AI asistenti. Obsah má jasnou strukturu, strojově čitelná data a logické souvislosti.'),
         ('Technické SEO podle nových pravidel', 'Hlídáme vše, co dnes rozhoduje o viditelnosti: rychlost načtení, čistý kód, nadpisy, odkazy a bezchybné indexování.'),
         ('Obsah připravený pro AI odpovědi', 'Texty píšeme tak, aby z nich vyhledávače i AI dokázaly vytáhnout přímou odpověď na otázku zákazníka, a ne jen odkaz.'),
         ('Rychlost, struktura a sémantika v kódu', 'Žádné zbytečné nadstavby. Web se načte rychle na mobilu i na starším připojení a jeho kód dává smysl i za pár let.'),
         ('Moderní design, výkon a konverze', 'Web má hezky vypadat a zároveň přivádět poptávky. Sledujeme, kudy návštěvník prochází, a vedeme ho k akci.')]
    pillars = ''.join(f'<li class="blist__i rv"><span class="blist__n">0{i + 1}</span><h3>{E(h)}</h3><p>{E(t)}</p></li>' for i, (h, t) in enumerate(P))
    STEPS = [('Discovery & Analýza', 'Zmapujeme vaše byznysové procesy, datovou strukturu a definujeme problémová místa, která má nový systém vyřešit.'),
             ('Technologická architektura', 'Navrhneme ideální strukturu, vybereme správné technologie a vyřadíme vše, co nepřináší reálnou hodnotu. Zpracujeme vizuální prototyp a ukážeme, jak bude produkt fungovat ještě před finálním vývojem.'),
             ('Harmonogram a rozpočet', 'Připravíme detailní mapu projektu s jasnými milníky, prioritami a fixním finančním rámcem. Získáte absolutní přehled o termínech a rozpočtu. Žádná překvapení, pouze definované kroky.'),
             ('Realizace a nasazení', 'Průběžně s vámi testujeme dílčí verze. Finální produkt bezpečně nasadíme do ostrého provozu a zaškolíme váš tým. Ohlídáme stabilitu a postaráme se o další rozvoj.')]
    steps = ''.join(f'<article class="card rv"><div class="card__b"><span class="kick">0{i + 1}</span><h3 class="h3x">{E(h)}</h3><p>{E(t)}</p></div></article>' for i, (h, t) in enumerate(STEPS))
    TECH = [('Výkon & Rychlost', 'Rychlost odezvy a stabilita pod zátěží jsou prioritou. Výkon produktu měříme a optimalizujeme již od prvního nasazení.'),
            ('Škálovatelná architektura', 'Stavíme systémy s robustním základem. Vaše aplikace bude připravena růst ruku v ruce s tím, jak se bude zvětšovat váš byznys.'),
            ('Udržitelnost řešení', 'Nepíšeme jednorázové skripty. Klademe důraz na čistou architekturu a udržitelný základ, který lze snadno rozšiřovat a spravovat roky.'),
            ('Bezpečné nasazení', 'Od prvotního prototypu až po spuštění do produkce. Zajišťujeme plynulý přechod a nasazení bez zbytečného provozního chaosu a výpadků.')]
    tech = ''.join(f'<article class="card rv"><div class="card__b"><h3 class="h3x">{E(h)}</h3><p>{E(t)}</p></div></article>' for h, t in TECH)
    code = """<span class="c-k">{</span>
  <span class="c-p">"@type"</span>: <span class="c-s">"Organization"</span>,
  <span class="c-p">"name"</span>: <span class="c-s">"CLARIX"</span>,
  <span class="c-p">"legalName"</span>: <span class="c-s">"Q9-Dimensions s.r.o."</span>,
  <span class="c-p">"telephone"</span>: <span class="c-s">"+420 606 589 032"</span>,
  <span class="c-p">"email"</span>: <span class="c-s">"info@clarix.cz"</span>,
  <span class="c-p">"address"</span>: <span class="c-s">"Nerudova 209/10, 118 00 Praha 1"</span>,
  <span class="c-p">"knowsAbout"</span>: [<span class="c-s">"CRM systémy"</span>, <span class="c-s">"Weby nové generace"</span>, <span class="c-s">"Aplikace na míru"</span>]
<span class="c-k">}</span>"""
    faq = [('Co znamená „web nové generace“?', 'Web, kterému rozumí vyhledávače i AI asistenti: jasná struktura, strojově čitelná data, technické SEO, rychlé načtení i na mobilu a obsah psaný tak, aby z něj AI dokázala vytáhnout přímou odpověď.'),
           ('Jak probíhá spolupráce?', 'Ve čtyřech fázích: Discovery & analýza, technologická architektura s vizuálním prototypem, harmonogram a rozpočet s jasnými milníky a nakonec realizace a nasazení včetně zaškolení vašeho týmu.'),
           ('Jak hlídáte termíny a rozpočet?', 'Před vývojem připravíme detailní mapu projektu s milníky, prioritami a fixním finančním rámcem. Pracujeme v rychlých iteracích, takže máte nad produktem neustálou kontrolu a první verze dostáváte velmi brzy.')]
    faqh = ''.join(f'<div class="qa"><button class="qa__q">{E(q)}<i class="qa__pl"></i></button><div class="qa__a"><p>{E(a)}</p></div></div>' for q, a in faq)
    lead = 'Navrhujeme a vyvíjíme moderní weby, ve kterých je AI a její nový způsob vyhledávání hluboce zakořeněn už v samotném kódu. Stavíme weby, které jsou rychlé, srozumitelné pro vyhledávače i AI asistenty a připravené na budoucnost online vyhledávání.'
    body = hero('AI vyhledávání · kód · budoucnost', 'Weby nové generace', [lead], [('Nezávazná konzultace', '#kontakt'), ('Projekty a reference', 'pripadove-studie.html')],
                '<ul class="pills"><li>Moderní design a UX</li><li>Technické SEO</li><li>Příprava na AI vyhledávání</li></ul>', img('images/weby/ruka-tmava.webp'))
    body += f'''
<section class="sec"><div class="sec__head"><p class="label sec__k">01 / Co je uvnitř</p><h2 class="sec__t rv">Weby pro to, co přichází.</h2><div class="sec__intro rv"><p>Rychlé, srozumitelné a výkonné weby optimalizované pro vyhledávání i AI. Pět věcí, které stavíme do každého webu.</p></div></div>
<div class="sec__body"><ol class="blist">{pillars}</ol></div></section>

<section class="sec"><div class="sec__head"><p class="label sec__k">02 / Strojově čitelná data</p><h2 class="sec__t rv">Takhle web vidí AI asistent.</h2><div class="sec__intro rv"><p>Vedle textu pro lidi nese web i data pro stroje. Vyhledávač a AI asistent z nich přesně vyčtou, kdo jste, co nabízíte a jak vás kontaktovat.</p></div></div>
<div class="sec__body"><div class="codep rv"><div class="codep__bar"><i></i><i></i><i></i><span>clarix.cz · strukturovaná data</span></div><pre>{code}</pre></div>
<div class="cards cards--3 cards--sm"><article class="card rv"><div class="card__b"><span class="kick">Vyhledávač</span><p>Rozumí, o čem stránka je, a správně ji zařadí.</p></div></article><article class="card rv"><div class="card__b"><span class="kick">AI asistent</span><p>Dokáže odpovědět přímo, s vaším jménem a kontaktem.</p></div></article><article class="card rv"><div class="card__b"><span class="kick">Zákazník</span><p>Najde odpověď rychleji a dostane se k vám.</p></div></article></div></div></section>

<section class="sec"><div class="sec__head"><p class="label sec__k">03 / Proces</p><h2 class="sec__t rv">Od první schůzky po spuštěný web.</h2><div class="sec__intro rv"><p>Spolupráce je transparentní a přesně definovaná od A do Z. Každá fáze má jasně stanovený cíl, časový rámec a hmatatelný výstup.</p></div></div>
<div class="sec__body"><div class="cards cards--2">{steps}</div></div></section>

<section class="sec"><div class="sec__head"><p class="label sec__k">04 / Technologie</p><h2 class="sec__t rv">Technologie jako nástroj. Ne cíl.</h2><div class="sec__intro rv"><p>Pracujeme s moderním technologickým stackem, který zaručuje stabilitu, bezpečnost a bezproblémové škálování do budoucna.</p></div></div>
<div class="sec__body"><div class="cards cards--2">{tech}</div></div></section>

<section class="sec"><div class="sec__head"><p class="label sec__k">05 / Z naší dílny</p><h2 class="sec__t rv">CLARIX Web Auditor</h2><div class="sec__intro rv"><p>Vlastní nástroj, kterým web před i po spuštění prověříme.</p></div></div>
<div class="sec__body"><a class="feat rv" href="pripadove-studie.html"><div class="feat__img"><img src="img/clarix-web-auditor-svetla.webp" alt="CLARIX Web Auditor" loading="lazy"></div><div class="feat__t"><p>Automatický systém pro komplexní analýzu firemních webových stránek. Kontroluje technické provedení, UX, obsah, SEO, strukturu webu a další oblasti ovlivňující jeho výkon. Výsledkem je profesionální audit s prioritizovanými problémy a konkrétními doporučeními ke zlepšení.</p><span class="lnk">Všechny projekty <i>↗</i></span></div></a></div></section>

<section class="faq sec--faq"><div class="faq__left"><p class="label">06 / Časté otázky</p><h3>Než začneme</h3></div><div><div class="faq__list">{faqh}</div></div></section>
''' + contact('Chcete web, který obstojí v nové době vyhledávání?', 'Domluvte si nezávaznou konzultaci a připravíme řešení na míru.')
    return shell('weby-nove-generace.html', 'Weby nové generace · CLARIX', lead[:155], body, 'p2')


def legal():
    d = load('zasady-ochrany-osobnich-udaju')
    main = d.find('main') or d.body
    for e in main(['form']): e.decompose()
    h1 = txt(main.find('h1')) if main.find('h1') else 'Zásady ochrany osobních údajů'
    parts = []
    for el in main.find_all(['h2', 'h3', 'p', 'li']):
        if el.find_parent('li') and el.name != 'li': continue
        t = txt(el).replace('Ozveme se nejpozději', 'Odpovíme nejpozději')
        if not t: continue
        if el.name == 'li': parts.append(f'<p class="li">— {E(t)}</p>')
        elif el.name == 'p' and not el.find_parent('li'): parts.append(f'<p>{E(t)}</p>')
        elif el.name in ('h2', 'h3'): parts.append(f'<{el.name}>{E(t)}</{el.name}>')
    body = f'<section class="ph ph--plain"><div class="ph__top"><p class="label ph__k">Právní informace</p><h1 class="ph__t ph__t--sm">{E(h1)}</h1></div></section><section class="prose">{"".join(parts)}</section>' + contact()
    return shell('zasady-ochrany-osobnich-udaju.html', h1 + ' · CLARIX', h1, body, 'p1')


def sluzby():
    h, en = sluzby_page.build(hero, contact, shell)
    h2, en2 = crm_page.build(hero, contact, shell)
    open(os.path.join(OUT, 'all-in-one.html'), 'w', encoding='utf-8').write(h2)
    en.update(en2)
    en['Domluvte si nezávaznou konzultaci a připravíme řešení na míru.'] = 'Book a free consultation and we will prepare a tailor-made solution.'
    en['Chcete některé z práv uplatnit? Napište na info@clarix.cz. Odpovíme nejpozději do jednoho měsíce.'] = 'Want to exercise any of these rights? Write to info@clarix.cz. We will respond within one month at the latest.'
    open(os.path.join(OUT, 'i18n-sluzby.js'), 'w', encoding='utf-8').write(
        'window.CLARIX_EN_EXTRA=Object.assign(window.CLARIX_EN_EXTRA||{},' + json.dumps(en, ensure_ascii=False) + ');\n')
    return h

PAGES = {
    'sluzby': lambda: sluzby(),
    'business-growth': lambda: generic('business-growth', 'p4'),
    'lead-generation': lambda: generic('lead-generation', 'p5'),
    'reklamni-kampane': lambda: generic('reklamni-kampane', 'p6'),
    'o-nas': lambda: generic('o-nas', 'p2'),
    'weby-nove-generace': weby,
    'pripadove-studie': projects,
    'zasady-ochrany-osobnich-udaju': legal,
}
for name, fn in PAGES.items():
    h = fn()
    open(os.path.join(OUT, name + '.html'), 'w', encoding='utf-8').write(h)
    print(name, len(h))

print('charts unused:', [k for k in charts.CHARTS if k not in USED])
for rel, local in sorted(need_imgs):
    dst = os.path.join(OUT, local)
    if os.path.exists(dst): continue
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    r = subprocess.run(['curl', '-s', '-f', '-o', dst, 'https://www.clarix.cz/images/' + rel])
    print('img', local, 'ok' if r.returncode == 0 else 'FAIL')
