"""ALL IN ONE · CLARIX CRM page, built from crm_data (cs|en strings)."""
import html
import crm_data as D
E = html.escape
EN = {}


def t(s):
    cs, en = s.split('|', 1)
    EN[' '.join(cs.split())] = en
    return E(cs)


SOON = 'Připravujeme|Coming soon'


def bullets(bs):
    out = []
    for b in bs:
        soon = b.startswith('!')
        b = b.lstrip('!')
        tag = f'<span class="soon">{t(SOON)}</span>' if soon else ''
        out.append(f'<li>{tag}<span>{t(b)}</span></li>')
    return '<ul class="mod__ul">' + ''.join(out) + '</ul>'


def mod(i, m):
    title, sub, needs, bs = m
    allsoon = all(b.startswith('!') for b in bs)
    soon = f'<span class="soon">{t(SOON)}</span>' if allsoon else ''
    nd = f'<p class="mod__need"><span>{t("Potřebuje|Requires")}</span> <b>{t(needs)}</b></p>' if needs else ''
    return (f'<details class="mod"><summary><span class="mod__n">{i:02d}</span><span class="mod__h"><span class="mod__t">{t(title)}</span>{soon}</span>'
            f'<span class="mod__s">{t(sub)}</span><i class="mod__x"></i></summary><div class="mod__b">{nd}{bullets(bs)}</div></details>')


def sec(kick, title, intro, body, sid='', extra_head=''):
    k = f'<p class="label sec__k">{t(kick)}</p>'
    i = ''.join(f'<p>{t(x)}</p>' for x in intro)
    return (f'<section class="sec sec--svc"{f" id={chr(34)}{sid}{chr(34)}" if sid else ""}><div class="sec__head">{k}<h2 class="sec__t rv">{t(title)}</h2>'
            f'<div class="sec__intro rv">{i}</div>{extra_head}</div><div class="sec__body">{body}</div></section>')


def build(hero, contact, shell):
    EN.clear()
    nb, nm = len(D.BASE), sum(len(g[1]) for g in D.GROUPS)
    t('Řešení ALL IN ONE|The ALL IN ONE solution'); t('CLARIX CRM|CLARIX CRM'); t(D.INTRO[0])
    t('Domluvte si nezávaznou konzultaci|Book a free consultation'); t('Co všechno umí|What it can do')
    stats = (f'<div class="rows rows--stat"><div class="row"><strong class="stat">{nb}</strong><span class="tx">{t("částí základu|core areas")}</span></div>'
             f'<div class="row"><strong class="stat">{nm}</strong><span class="tx">{t("volitelných modulů|optional modules")}</span></div>'
             f'<div class="row"><strong class="stat">1</strong><span class="tx">{t("místo pro celý obchod|place for your whole business")}</span></div></div>')
    body = hero('Řešení ALL IN ONE', 'CLARIX CRM', [D.INTRO[0].split('|')[0]],
                [('Domluvte si nezávaznou konzultaci', '#kontakt'), ('Co všechno umí', '#zaklad')], stats)

    chain = ''.join(f'<li><span class="flowl__n">0{i + 1}</span><span class="flowl__t">{t(s)}</span></li>' for i, s in enumerate(
        ['Reklama|Advertising', 'Web|Website', 'CRM|CRM', 'Obchodník|Salesperson', 'Zákazník|Customer', 'Zpět do Mety|Back to Meta']))
    body += sec('01 / All in one|01 / All in one', 'Reklama, web a obchod v jednom systému.|Ads, website and sales in one system.', D.INTRO[1:],
                f'<div class="xbox rv"><p class="xbox__k">{t("Cesta zákazníka|The customer journey")}</p><ol class="flowl flowl--loop">{chain}</ol>'
                f'<p class="xbox__p">{t("Kampaně, kreativu a web pro vás postavíme my. CLARIX CRM je propojí: každý kontakt nese svůj zdroj a výsledek se vrací zpátky do reklamy.|We build your campaigns, creative and website. CLARIX CRM connects them: every contact carries its source, and the outcome flows back into your ads.")}</p></div>'
                + f'<a class="lnk" href="sluzby.html">{t("Všechny služby|All services")} <i>↗</i></a>')
    EN['Všechny služby ↗'] = 'All services ↗'

    who = ''.join(f'<li class="blist__i rv"><span class="blist__n">0{i + 1}</span><p class="blist__wide">{t(w)}</p></li>' for i, w in enumerate(D.WHO))
    body += sec('02 / Komu pomůže|02 / Who it helps', 'Pro koho je CLARIX CRM|Who CLARIX CRM is for', [], f'<ol class="blist blist--2">{who}</ol>')

    how = ''.join(f'<li class="blist__i rv"><span class="blist__n">0{i + 1}</span><h3>{t(h)}</h3><p>{t(p)}</p></li>' for i, (h, p) in enumerate(D.HOW))
    body += sec('03 / Jak to funguje|03 / How it works', 'Vaše CRM, vaše data|Your CRM, your data', [], f'<ol class="blist">{how}</ol>')

    base = ''.join(mod(i + 1, m) for i, m in enumerate(D.BASE))
    body += sec('04 / Základ|04 / Core', 'Základ, který má každé CRM|The core every CRM includes',
                ['Klikněte na kteroukoli část a uvidíte, co přesně umí.|Click any part to see exactly what it does.'], f'<div class="mods">{base}</div>', 'zaklad')

    gh, n = '', 0
    for g, mods in D.GROUPS:
        gh += f'<p class="mods__g">{t(g)}</p><div class="mods">'
        for m in mods:
            n += 1
            gh += mod(n, m)
        gh += '</div>'
    body += sec('05 / Volitelné moduly|05 / Optional modules', 'Moduly podle toho, co využijete|Modules for what you will use',
                ['Každý modul si vyberete zvlášť. U některých je napsáno, co ke svému fungování potřebují.|You choose each module separately. Some list what they need in order to work.'], gh, 'moduly')

    allc = ''.join(f'<li>{"<span class=" + chr(34) + "soon" + chr(34) + ">" + t(SOON) + "</span>" if a.startswith("!") else ""}<span>{t(a.lstrip("!"))}</span></li>' for a in D.ALL)
    body += sec('06 / U všech klientů|06 / For every client', 'U všech klientů stejné|The same for every client', [], f'<ul class="mod__ul mod__ul--all rv">{allc}</ul>')

    ct = 'Domluvte si nezávaznou konzultaci.|Book a free consultation.'
    cl = 'Projdeme, jak dnes pracujete s poptávkami, a navrhneme základ a moduly, které opravdu využijete.|We go through how you handle enquiries today and propose the core and the modules you will really use.'
    body += contact(t(ct) and ct.split('|')[0], t(cl) and cl.split('|')[0])
    return shell('all-in-one.html', 'ALL IN ONE · CLARIX CRM', D.INTRO[0].split('|')[0][:155], body, 'p3'), dict(EN)
