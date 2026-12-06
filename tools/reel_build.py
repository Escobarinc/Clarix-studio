"""Builds the ALL IN ONE live showreel markup into index.html + EN strings into i18n-reel.js."""
import sys, os, re, json, html
W = sys.argv[1]
E = html.escape
EN = {}


def t(cs, en):
    EN[' '.join(cs.split())] = en
    return E(cs)


CH = [
    ('01 · Kreativa', '01 · Creative', 'Reklama, která zastaví palec.', 'Ads that stop the scroll.',
     'Bannery, videa 9:16, AI hlas a titulky. Desítky variant na test.', 'Banners, 9:16 video, AI voice-over and captions. Dozens of variants to test.'),
    ('02 · Meta', '02 · Meta', 'Kampaně na Facebooku a Instagramu.', 'Campaigns on Facebook and Instagram.',
     'Struktura, publika, A/B testy a serverové měření.', 'Structure, audiences, A/B tests and server-side tracking.'),
    ('03 · Web', '03 · Website', 'Web napojený na měření a CRM.', 'A website wired to tracking and the CRM.',
     'Landing page s formulářem. Každá poptávka nese svůj zdroj.', 'A landing page with a form. Every enquiry carries its source.'),
    ('04 · CLARIX CRM', '04 · CLARIX CRM', 'Každý zájemce v CRM. Sám.', 'Every lead in the CRM. Automatically.',
     'Se zdrojem, reklamou a odpověďmi z formuláře. Zákazník hned dostane e-mail.', 'With its source, ad and form answers. The customer gets an e-mail right away.'),
    ('05 · Obchod', '05 · Sales', 'Obchodník ví, komu volat.', 'Salespeople know whom to call.',
     'Zavolat teď, zapsat výsledek, naplánovat další krok.', 'Call now, log the result, schedule the next step.'),
    ('06 · Vyhodnocení', '06 · Reporting', 'Vidíte, co reklama skutečně vrací.', 'See what your ads really bring back.',
     'Od útraty po zákazníky. A výsledek zpátky do Mety.', 'From spend to customers. And the outcome back to Meta.'),
]


def vis(i):
    if i == 0:
        ads = [('4:5', t('Weby nové generace', 'Next-generation websites'), t('Domluvte si konzultaci', 'Book a consultation')),
               ('1:1', 'ALL IN ONE', 'CLARIX CRM'),
               ('9:16', t('Reklama, která zastaví palec.', 'Ads that stop the scroll.'), '▶ Reels')]
        tiles = ''.join(f'<div class="ar__tile ar__tile--{k}"><b class="ar__ad">{h}</b><em class="ar__adc">{c}</em><span>{r}</span></div>'
                        for k, (r, h, c) in enumerate(ads))
        return f'<div class="ar__tiles">{tiles}</div><div class="ar__chips"><span>{t("Háček 0–3 s", "Hook 0–3 s")}</span><span>{t("AI hlas v češtině", "Czech AI voice")}</span><span>{t("Titulky", "Captions")}</span></div>'
    if i == 1:
        chips = ''.join(f'<span>{t(a, b)}</span>' for a, b in [('Široké cílení', 'Broad targeting'), ('Podobná publika', 'Lookalike audiences'),
                                                                ('A/B test', 'A/B test'), ('Pixel + Conversions API', 'Pixel + Conversions API'), ('Kontrola pravidel ✅', 'Policy check ✅')])
        return (f'<div class="ar__phone"><div class="ar__post"><div class="ar__ph"><i></i><b>CLARIX</b><em>{t("Sponzorováno", "Sponsored")}</em></div>'
                f'<div class="ar__creative"><b>CLARIX CRM</b><em>{t("Jedno místo pro celý obchod.", "One place for your whole business.")}</em></div><div class="ar__cta"><span>{t("Domluvte si konzultaci", "Book a consultation")}</span><b>{t("Zjistit více", "Learn more")}</b></div></div></div>'
                f'<div class="ar__stack">{chips}</div>')
    if i == 2:
        return (f'<div class="ar__browser"><div class="ar__bar"><i></i><i></i><i></i><span>clarix.cz</span></div><div class="ar__page">'
                f'<div class="ar__hero"><p>{t("Weby nové generace", "Next-generation websites")}</p></div>'
                f'<div class="ar__form"><p>{t("Nezávazná konzultace", "Free consultation")}</p><span class="ar__f"><em>{t("Jméno", "Name")}</em><b>Jana K.</b></span>'
                f'<span class="ar__f"><em>{t("Telefon", "Phone")}</em><b>+420 ••• ••• •••</b></span><span class="ar__send">{t("Odeslat", "Send")}</span>'
                f'<span class="ar__ok">✓ {t("Odesláno", "Sent")}</span></div></div></div>')
    if i == 3:
        rows = ''.join(f'<span class="ar__row"><em>{t(a, b)}</em><b>{t(c, d)}</b></span>' for a, b, c, d in [
            ('Zdroj', 'Source', 'Instagram · placená', 'Instagram · paid'), ('Reklama', 'Ad', 'Video 9:16 · varianta B', '9:16 video · variant B'),
            ('Formulář', 'Form', 'Nezávazná konzultace', 'Free consultation'), ('Souhlas', 'Consent', 'Uložen ✓', 'Stored ✓')])
        return (f'<div class="ar__card"><div class="ar__ch"><i>JK</i><div><b>Jana K.</b><em>{t("Nový kontakt", "New contact")}</em></div>'
                f'<span class="ar__st"><s>{t("Nový", "New")}</s><s>{t("Kvalifikovaný", "Qualified")}</s></span></div>{rows}</div>'
                f'<div class="ar__toast">✉ {t("Automatická odpověď odeslána", "Automatic reply sent")}</div>')
    if i == 4:
        ppl = [('JK', 'Jana K.'), ('PM', 'Petr M.'), ('LD', 'Lucie D.'), ('TB', 'Tomáš B.'), ('ES', 'Eva S.')]
        rows = ''.join(f'<span class="ar__p"><i>{a}</i><b>{n}</b><em>{t("Zavolat", "Call")}</em></span>' for a, n in ppl)
        return (f'<div class="ar__widget"><p>{t("Zavolat teď", "Call now")}</p>{rows}</div>'
                f'<div class="ar__modal"><p>{t("Zapsat výsledek", "Log result")}</p><span class="ar__pick">{t("Má zájem", "Interested")}</span>'
                f'<span class="ar__row"><em>{t("Další krok", "Next step")}</em><b>{t("Schůzka zítra 10:00", "Meeting tomorrow 10:00")}</b></span></div>')
    if i == 5:
        bars = ''.join(f'<span class="ar__bar2" style="--w:{w}%"><em>{t(a, b)}</em><i></i></span>' for a, b, w in [
            ('Útrata', 'Spend', 100), ('Kontakty', 'Contacts', 74), ('Kvalitní', 'Qualified', 46), ('Zákazníci', 'Customers', 24)])
        sem = ''.join(f'<span class="ar__sem ar__sem--{c}"><i></i>{t(a, b)}</span>' for c, a, b in [('g', 'Nechat', 'Keep'), ('o', 'Sledovat', 'Watch'), ('r', 'Vyměnit', 'Replace')])
        return (f'<div class="ar__money"><p>{t("Cesta peněz", "Money path")}</p>{bars}</div><div class="ar__sems">{sem}</div>'
                f'<div class="ar__back">↻ {t("Výsledky z CRM zpět do Mety", "CRM results back to Meta")}</div>')


chs = ''
for i, (k, ke, h, he, s, se) in enumerate(CH):
    chs += (f'<div class="ar__ch-{i} ar__chap" data-i="{i}"><div class="ar__txt"><p class="ar__k">{t(k, ke)}</p><h3 class="ar__h">{t(h, he)}</h3>'
            f'<p class="ar__s">{t(s, se)}</p></div><div class="ar__vis">{vis(i)}</div></div>')
chs += (f'<div class="ar__chap ar__fin" data-i="6"><img src="img/clarix-logo-svetle.png" alt="CLARIX"><h3>{t("All in one.", "All in one.")}</h3>'
        f'<p>{t("Reklama, kreativa, web a CRM od jednoho týmu.", "Ads, creative, website and CRM from one team.")}</p></div>')
segs = ''.join('<i><b></b></i>' for _ in range(7))
stage = (f'<div class="ar" id="aio" aria-label="CLARIX ALL IN ONE"><div class="ar__stage">'
         f'<div class="ar__top"><span>CLARIX · ALL IN ONE</span><span class="ar__prog">{segs}</span></div>{chs}</div></div>')

p = os.path.join(W, 'index.html')
s = open(p, encoding='utf-8').read()
s = re.sub(r'<div class="reel__media" id="reelMedia">.*?</div>\n      <span class="reel__r">[^<]*</span>',
           '<div class="reel__media" id="reelMedia">\n        ' + stage +
           f'\n        <a class="reel__play" href="all-in-one.html"><i><svg width="12" height="14" viewBox="0 0 12 14"><path d="M0 0l12 7-12 7z"/></svg></i>{t("Prohlédnout řešení ALL IN ONE", "Explore the ALL IN ONE solution")}</a>\n      </div>\n      <span class="reel__r">All in one</span>',
           s, count=1, flags=re.S)
if 'reel.js' not in s:
    s = s.replace('<script src="i18n.js?v=36"></script>', '<script src="reel.js?v=36"></script>\n<script src="i18n-reel.js?v=36"></script>\n<script src="i18n.js?v=36"></script>', 1)
open(p, 'w', encoding='utf-8').write(s)
open(os.path.join(W, 'i18n-reel.js'), 'w', encoding='utf-8').write(
    'window.CLARIX_EN_EXTRA=Object.assign(window.CLARIX_EN_EXTRA||{},' + json.dumps(EN, ensure_ascii=False) + ');\n')
print('ok', len(EN), s.count('ar__chap'))
