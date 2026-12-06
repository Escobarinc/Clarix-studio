"""Static chart markup for CLARIX subpages (animated by CSS once .is-in is set)."""
import html
E = html.escape


def wrap(kind, inner, cap=''):
    return f'<div class="chart chart--{kind}" data-chart>{inner}{f"<p class=\"chart__cap\">{E(cap)}</p>" if cap else ""}</div>'


def tiles(items):
    return '<div class="tiles">' + ''.join(f'<div class="tile"><span class="tile__l">{E(l)}</span><strong class="tile__v">{E(v)}</strong><span class="tile__s">{E(s)}</span></div>' for l, v, s in items) + '</div>'


def waterfall():
    rows = [('Tržby', '12,0 mil. Kč', 0, 100, 'base', '100 %'), ('Náklady dodání', '− 6,4 mil. Kč', 46.7, 53.3, 'neg', 'zbývá 5,6 mil. Kč'),
            ('Náklady obsluhy', '− 2,0 mil. Kč', 30, 16.7, 'neg', 'zbývá 3,6 mil. Kč'), ('Distribuce', '− 0,9 mil. Kč', 22.5, 7.5, 'neg', 'zbývá 2,7 mil. Kč'),
            ('Příspěvek firmě', '2,7 mil. Kč', 0, 22.5, 'acc', '22,5 % tržeb')]
    h = ''.join(f'<div class="wf__row wf__row--{k}"><span class="wf__l">{E(l)}</span><span class="wf__t"><i style="--x:{x}%;--w:{w}%"></i></span><b class="wf__v">{E(v)}</b><span class="wf__n">{E(n)}</span></div>' for l, v, x, w, k, n in rows)
    return wrap('wf', tiles([('Tržby', '12,0 mil. Kč', 'Výchozí objem'), ('Přímé náklady', '9,3 mil. Kč', '77,5 % tržeb'), ('Příspěvek po přímých nákladech', '2,7 mil. Kč', '22,5 % tržeb')]) + f'<div class="wf">{h}</div>',
                'Údaje v mil. Kč · jediné modelové období')


def bars(items):
    mx = max(v for _, v in items)
    return '<ul class="bars" data-chart>' + ''.join(f'<li><span class="bars__l">{E(l)}</span><span class="bars__t"><i style="--w:{v / mx * 100:.1f}%"></i></span><b>{v} %</b></li>' for l, v in items) + '</ul>'


def matrix(points, xl, yl, lo='nízká', hi='vysoká'):
    """points: (mark, name, note, x 0-100, y 0-100, verdict)"""
    dots = ''.join(f'<span class="mx__p" style="--x:{x}%;--y:{y}%"><b>{E(m)}</b></span>' for m, n, t, x, y, v in points)
    leg = ''.join(f'<li><b>{E(m)}</b><div><strong>{E(n)}</strong><span>{E(t)}</span></div><em>{E(v)}</em></li>' for m, n, t, x, y, v in points)
    return wrap('mx', f'<div class="mx"><div class="mx__plot"><span class="mx__yl">{E(yl)} ↑</span><span class="mx__xl">{E(xl)} →</span>{dots}</div><ul class="mx__leg">{leg}</ul></div>')


def lines(series, xlabels, ylabels, vb=(1080, 420)):
    """series: (name, path d, color)"""
    w, h = vb
    grid = ''.join(f'<line x1="90" x2="{w - 40}" y1="{y}" y2="{y}"/>' for y in ylabels.values())
    yt = ''.join(f'<text x="70" y="{y + 4}" text-anchor="end">{E(k)}</text>' for k, y in ylabels.items())
    xt = ''.join(f'<text x="{x}" y="{h - 20}" text-anchor="middle">{E(k)}</text>' for k, x in xlabels.items())
    ps = ''.join(f'<path class="ln__p" d="{d}" stroke="{c}" pathLength="1"/>' for n, d, c in series)
    leg = ''.join(f'<li><i style="background:{c}"></i><span>{E(n)}</span></li>' for n, d, c in series)
    return wrap('ln', f'<svg class="ln" viewBox="0 0 {w} {h}" role="img"><g class="ln__g">{grid}</g><g class="ln__t">{yt}{xt}</g>{ps}</svg><ul class="ln__leg">{leg}</ul>')


def paired(items, l1, l2):
    rows = ''.join(f'<div class="pr__row"><span class="pr__l">{E(n)}</span><div class="pr__b"><span class="pr__t"><i style="--w:{a / 40 * 100:.0f}%"></i><b>{a} %</b></span><span class="pr__t pr__t--2"><i style="--w:{b / 40 * 100:.0f}%"></i><b>{b} %</b></span></div></div>' for n, a, b in items)
    return wrap('pr', tiles([('Podíl na tržbách', '49 %', 'standardizované dodávky a servisní smlouvy'), ('Podíl na příspěvku', '69 %', 'stejná dvojice na celkovém příspěvku firmy')]) +
                f'<ul class="ln__leg"><li><i style="background:#8a94a8"></i><span>{E(l1)}</span></li><li><i style="background:#4f8bff"></i><span>{E(l2)}</span></li></ul><div class="pr">{rows}</div>')


def funnel(steps, tl=None):
    """steps: (no, name, note, value, numeric, sub)"""
    mx = steps[0][4]
    rows = ''.join(f'<div class="fn__row"><span class="fn__no">{E(no)}</span><div class="fn__m"><strong>{E(n)}</strong><span>{E(t)}</span></div><span class="fn__t"><i style="--w:{max(v / mx * 100, 2.5):.1f}%"></i></span><b class="fn__v">{E(val)}</b><em class="fn__s">{E(s)}</em></div>' for no, n, t, val, v, s in steps)
    return wrap('fn', f'<div class="fn">{rows}</div>' + (tiles(tl) if tl else ''))


def split_funnel(steps):
    """steps: (no, name, total, share, mobile, desktop, drop)"""
    mx = steps[0][2]
    f = lambda n: f'{n:,}'.replace(',', ' ')
    rows = ''.join(f'<div class="fn__row fn__row--sp"><span class="fn__no">{no}</span><div class="fn__m"><strong>{E(n)}</strong><span>{E(sh)}</span></div><span class="fn__t fn__t--sp" style="--w:{t / mx * 100:.1f}%"><i style="flex:{m}"></i><u style="flex:{d}"></u></span><b class="fn__v">{f(t)}</b><em class="fn__s">{E(dr)}</em></div>' for no, n, t, sh, m, d, dr in steps)
    return wrap('fn', tiles([('Návštěvníci', '10 000', 'Mobil 6 000 · Počítač 4 000'), ('Dokončené nákupy', '600', '6,0 % z výchozí návštěvnosti'), ('Největší ztráta', '4 800', 'Detail produktu → košík'), ('Dokončení objednávky', '66,7 % / 81,8 %', 'Mobil / počítač')]) +
                '<ul class="ln__leg"><li><i style="background:#4f8bff"></i><span>Mobil</span></li><li><i style="background:#9fd8ff"></i><span>Počítač</span></li></ul>' + f'<div class="fn">{rows}</div>')


def sources():
    rows = [('A / Vyhledávání', 317, 70, '1 095 Kč', 1095), ('B / Sociální sítě', 263, 86, '891 Kč', 891), ('C / Obsah a remarketing', 200, 78, '983 Kč', 983)]
    h = ''.join(f'<div class="src__row"><strong>{E(n)}</strong><div class="src__c"><span class="src__t"><i style="--w:{c / 317 * 100:.0f}%"></i></span><b>{c}</b></div><div class="src__c"><span class="src__t src__t--2"><i style="--w:{q / 317 * 100:.0f}%"></i></span><b>{q}</b></div><em>{E(p)}</em></div>' for n, c, q, p, _ in rows)
    return wrap('src', '<div class="src"><div class="src__row src__row--h"><span>Kanál</span><span>Kontakty</span><span>Kvalifikované</span><span>Média / kvalifikovaný</span></div>' + h + '</div>', '780 kontaktů / 234 kvalifikovaných')


def columns(items, unit_note=''):
    """items: (top, value label, height %, bottom)"""
    return wrap('col', '<div class="col">' + ''.join(f'<div class="col__c"><b>{E(v)}</b><span class="col__b"><i style="--h:{h}%"></i></span><strong>{E(t)}</strong><em>{E(b)}</em></div>' for t, v, h, b in items) + '</div>', unit_note)


def model_b():
    B = [30, 45, 60, 75, 90]; O = [74, 102, 124, 143, 157]
    C = [o * 650 - b * 1000 - 11000 for o, b in zip(O, B)]
    f = lambda n: f'{n:,}'.replace(',', ' ')
    chips = ''.join(f'<button class="chip{" is-on" if i == 1 else ""}" data-i="{i}">{b} tis. Kč</button>' for i, b in enumerate(B))
    def cols(vals, mx, cls): return '<div class="col col--mb">' + ''.join(f'<div class="col__c{" is-on" if i == 1 else ""}" data-i="{i}"><b>{f(v)}</b><span class="col__b {cls}"><i style="--h:{v / mx * 100:.0f}%"></i></span><em>{B[i]} tis.</em></div>' for i, v in enumerate(vals)) + '</div>'
    data = ';'.join(f'{b}|{o}|{c}|{round(b * 1000 / o)}' for b, o, c in zip(B, O, C))
    return (f'<div class="chart chart--mb" data-chart data-mb="{data}"><div class="mb__chips">{chips}</div>'
            f'<div class="mb__grid"><div><span class="kick">Objednávky rostou</span><p class="mb__n">Počet objednávek podle mediální investice</p>{cols(O, 157, "")}</div>'
            f'<div><span class="kick">Příspěvek po marketingu</span><p class="mb__n">Po médiích a správě, před ostatní režií</p>{cols(C, max(C), "col__b--2")}</div></div>'
            f'<div class="tiles"><div class="tile"><span class="tile__l">Vybraný rozpočet</span><strong class="tile__v" data-mb-b>45 000 Kč</strong></div><div class="tile"><span class="tile__l">Objednávky</span><strong class="tile__v" data-mb-o>102</strong></div>'
            f'<div class="tile"><span class="tile__l">Náklad na objednávku</span><strong class="tile__v" data-mb-c>441 Kč</strong></div><div class="tile"><span class="tile__l">Příspěvek po marketingu</span><strong class="tile__v" data-mb-p>10 300 Kč</strong></div></div></div>')


KPI = [('Poměr poptávek přecházejících do jednání', 'M125 292 C170 274, 225 256, 270 240 S365 205, 415 198 S505 171, 560 162 S655 135, 705 129 S800 119, 850 110 S945 102, 995 95', '#4f8bff'),
       ('Průměrná hodnota zakázky', 'M125 314 C170 302, 225 293, 270 285 S365 272, 415 258 S505 240, 560 228 S655 212, 705 205 S800 190, 850 183 S945 176, 995 170', '#9fd8ff'),
       ('Opakované objednávky', 'M125 305 C170 295, 225 286, 270 282 S365 270, 415 257 S505 243, 560 230 S655 220, 705 209 S800 194, 850 180 S945 159, 995 150', '#b58cff')]
MONTHS = dict(zip(['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec'], [125, 270, 415, 560, 705, 850, 995]))
COH = [('Převzaté SQL', 'M72 135.9 L318.7 74.4 L565.3 48 L812 48', '#4f8bff'), ('Uskutečněná jednání', 'M72 267.8 L318.7 171.1 L565.3 83.2 L812 48', '#9fd8ff'), ('Uzavřené obchody', 'M72 326.3 L318.7 276.5 L565.3 159.3 L812 48', '#b58cff')]

# title -> (html, stop regex or None)
CHARTS = {
    'Kde se tržby mění v příspěvek pro firmu.': (waterfall, r'^Co z toho plyne'),
    'Kterou změnu ověřit nyní a kterou připravit později?': (lambda: matrix([
        ('01', 'Úprava cen a rozsahu', 'Rychlý test s vysokým dopadem.', 24, 78, 'Rychle ověřit'), ('02', 'Nový segment', 'Silný směr, ale náročnější příprava.', 76, 78, 'Připravit strategicky'),
        ('03', 'Automatizace reportingu', 'Průběžné zlepšení a úspora času.', 24, 24, 'Průběžně zlepšovat'), ('04', 'Rozšíření individuálních úprav', 'Vyšší náročnost, proto znovu ověřit rozsah.', 76, 24, 'Přehodnotit rozsah')],
        'Náročnost', 'Přínos'), r'^Kvalitativní ilustrace'),
    'Která změna posouvá výkon firmy?': (lambda: lines(KPI, MONTHS, {'40': 60, '30': 130, '20': 200, '10': 270, '0': 340}), r'^Výkon nesledujeme'),
    'Stejné tržby. Rozdílný přínos.': (lambda: paired([('Zakázková řešení', 34, 18), ('Standardizované dodávky', 27, 38), ('Servisní smlouvy', 22, 31), ('Doplňkový prodej', 17, 13)], 'Podíl na tržbách', 'Podíl na příspěvku po přímých nákladech'), r'^Standardizované dodávky a servis tvoří'),
    'Ne každé publikum má stejnou obchodní hodnotu.': (lambda: matrix([
        ('B', 'Stávající klienti', 'největší potenciál, nízká náročnost · 84 / 38', 38, 84, 'Začít zde'), ('A', 'B2B technologie', 'vysoký potenciál, vyšší náročnost · 78 / 78', 78, 78, 'Připravit'),
        ('C', 'Nová publika', 'střední potenciál, vyšší náročnost · 46 / 68', 68, 46, 'Ověřit'), ('D', 'Plošné oslovení', 'nižší potenciál, nízká náročnost · 32 / 26', 26, 32, 'Doplňkově')],
        'Náročnost', 'Potenciál'), r'^Jak by se rozhodovalo'),
    'Který zdroj přináší hodnotnější leady?': (sources, r'^Citlivost na kvalitu'),
    'Citlivost na kvalitu kontaktů': (lambda: columns([('25 % kvalifikace', '195 leadů', 71, '1 179 Kč / lead'), ('30 % kvalifikace', '234 leadů', 86, '983 Kč / lead'), ('35 % kvalifikace', '273 leadů', 100, '842 Kč / lead')]), r'^SQL / JEDNÁNÍ'),
    'Funnel končí až tam, kde vzniká obchodní výsledek.': (lambda: funnel([
        ('01', 'Kontakty', '230 000 Kč médií / CPL přibližně 295 Kč', '780', 780, '100 %'), ('02', 'Kvalifikované', 'potřeba, zájem, další krok', '234', 234, '30 % z kontaktů'),
        ('03', 'SQL', 'přijato obchodem', '140', 140, '60 % z kvalifikovaných'), ('04', 'Jednání', 'uskutečněná, ne pouze sjednaná', '≈ 98', 98, '70 % z SQL'), ('05', 'Uzavřeno', 'uzavřené obchody', '17', 17, '≈ 17,35 % z jednání')],
        [('Mediální náklad / kvalifikovaný lead', '983 Kč', ''), ('Mediální náklad / SQL', '1 643 Kč', ''), ('Mediální náklad / modelově uzavřený obchod', '≈ 13 529 Kč', '')]), r'^Objem uzavřeného obchodu'),
    'Jak s časem dozrávají výsledky jedné kohorty': (lambda: lines(COH, {'2. týden': 72, '4. týden': 318.7, '8. týden': 565.3, '12. týden': 812}, {'100 %': 48, '75 %': 121, '50 %': 194, '25 %': 267, '0 %': 340}, (860, 390)), r'^Proč záleží'),
    'Konverzní trychtýř. Nejdřív hledáme místo ztráty.': (lambda: split_funnel([
        ('01', 'Vstup na web', 10000, '100 % celkem', 6000, 4000, 'odchod —'), ('02', 'Detail produktu', 6000, '60 % celkem', 3300, 2700, 'odchod 4 000'), ('03', 'Vložení do košíku', 1200, '12 % celkem', 600, 600, 'odchod 4 800'),
        ('04', 'Zahájení objednávky', 800, '8 % celkem', 360, 440, 'odchod 400'), ('05', 'Dokončený nákup', 600, '6 % celkem', 240, 360, 'odchod 200')]), r'^Jak výstup čteme'),
    'Model A / služby. Z 3 000 návštěv může být jen 12 skutečných zakázek.': (lambda: funnel([
        ('01', 'Návštěvníci z reklamy', 'Lidé, kteří přišli na web z placených kampaní.', '3 000', 3000, '100 %'), ('02', 'Poptávky', 'Formuláře, telefonáty a další kontakty.', '120', 120, '4,0 % návštěv'),
        ('03', 'Relevantní poptávky', 'Kontakty odpovídající regionu a nabídce.', '48', 48, '40 % poptávek'), ('04', 'Skutečné zakázky', 'Případy, které se opravdu promění v obchod.', '12', 12, '25 % relevantních')],
        [('Cena poptávky', '500 Kč', '60 000 Kč / 120'), ('Cena relevantní poptávky', '1 250 Kč', '60 000 Kč / 48'), ('Cena získané zakázky', '5 000 Kč', '60 000 Kč / 12'), ('Návštěva → zakázka', '0,4 %', '12 z 3 000 návštěv')]), r'^Jak model číst'),
    'Model B / e-shop. Více objednávek ještě neznamená výhodnější růst.': (model_b, r'^(V čem je obchodní rozdíl|NAŠE LOGIKA)'),
}
