"""Služby: all seven CLARIX areas (content brief of 6. 12. 2026). Every text is a (cs, en) pair."""
import html
E = html.escape
EN = {}


def t(p):
    cs, en = p
    EN[' '.join(cs.split())] = en
    return E(cs)


AREAS = [
    dict(id='meta', kick=('01 / Výkonnostní marketing', '01 / Performance marketing'),
         h=('Reklama na Metě', 'Meta advertising'),
         intro=('Facebook a Instagram. Kampaně, které se učí na skutečných zákaznících, ne na vyplněných formulářích.',
                'Facebook and Instagram. Campaigns that learn from real customers, not from filled-in forms.'),
         items=[(('Strategie a struktura', 'Strategy and structure'), ('Kampaň, sestava a reklama, rozpočty a fáze učení.', 'Campaign, ad set and ad, budgets and the learning phase.')),
                (('Nastavení a správa', 'Setup and management'), ('Nové kampaně zakládáme vždy pozastavené. Spouštíte je vy.', 'New campaigns are always created paused. You launch them.')),
                (('Audit a reporty', 'Audit and reports'), ('Audit reklamního účtu, denní kontrola, týdenní a měsíční reporty srozumitelné pro majitele.', 'Ad account audit, daily checks, weekly and monthly reports written for owners.')),
                (('Publika', 'Audiences'), ('Široké cílení, vlastní a podobná publika, vyloučení stávajících zákazníků.', 'Broad targeting, custom and lookalike audiences, excluding existing customers.')),
                (('A/B testy', 'A/B tests'), ('Reklamy, texty, publika i formuláře.', 'Ads, copy, audiences and forms.')),
                (('Měření', 'Measurement'), ('Meta pixel a Conversions API (serverové měření), události, UTM a kontrola kvality dat.', 'Meta pixel and Conversions API (server-side tracking), events, UTM and data quality checks.')),
                (('Formuláře', 'Forms'), ('Okamžité formuláře na Metě i landing page s webovým formulářem.', 'Instant forms on Meta as well as landing pages with a web form.'))],
         extra='meta'),
    dict(id='kreativa', kick=('02 / Kreativa', '02 / Creative'),
         h=('Kreativa pro reklamy', 'Ad creative'),
         intro=('Desítky materiálů na jednu kampaň, připravených k testování.', 'Dozens of assets per campaign, ready for testing.'),
         items=[(('Statické reklamy', 'Static ads'), ('Bannery ve formátech 4:5, 1:1 a 9:16, karusely.', 'Banners in 4:5, 1:1 and 9:16, carousels.')),
                (('Video pro Reels a Stories', 'Video for Reels and Stories'), ('Formát 9:16: střih, titulky, animace, efekty.', '9:16 format: editing, captions, animation, effects.')),
                (('Hlas a titulky', 'Voice and captions'), ('Profesionální AI hlas v češtině a titulky synchronizované se slovy.', 'Professional Czech AI voice-over and word-synced captions.')),
                (('Motion graphics', 'Motion graphics'), ('Animované spoty a prémiové produktové spoty s vaším webem a aplikací v MacBooku a iPhonu.', 'Animated spots and premium product spots with your website and app on a MacBook and iPhone.')),
                (('Texty a háčky', 'Copy and hooks'), ('Texty reklam, háčky na první 3 vteřiny a varianty pro testování.', 'Ad copy, hooks for the first 3 seconds and variants for testing.')),
                (('Sezónní kampaně', 'Seasonal campaigns'), ('Například vánoční spoty.', 'Christmas spots, for example.')),
                (('Vlastní video engine', 'Our own video engine'), ('Znovupoužitelný nástroj pro opakovanou výrobu videí.', 'A reusable tool for producing videos again and again.'))],
         extra='formats'),
    dict(id='crm', kick=('03 / Leadgen a CRM', '03 / Lead gen and CRM'),
         h=('Leady a CLARIX LEAD CRM', 'Leads and CLARIX LEAD CRM'),
         intro=('Vlastní systém, ve kterém je každá poptávka z Mety i z webu na jednom místě.', 'Our own system that keeps every enquiry from Meta and from the web in one place.'),
         items=[(('Příjem poptávek', 'Incoming enquiries'), ('Z Mety i z webu. Scoring, kvalifikace a stavy. Více klientů v jednom systému.', 'From Meta and from the web. Scoring, qualification and statuses. Multiple clients in one system.')),
                (('Okamžitá odpověď', 'Instant reply'), ('Automatický e-mail nebo SMS zákazníkovi hned po odeslání formuláře: poděkování a podklady.', 'An automatic e-mail or SMS to the customer right after the form is sent: a thank-you and materials.')),
                (('Modul Kreativa', 'Creative module'), ('Úložiště a správa reklamních videí a bannerů.', 'Storage and management of ad videos and banners.')),
                (('Studio', 'Studio'), ('Podklady pro navolávání firem. AI ohodnotí web firmy, napíše posudek a jednu větu pro obchodníka a doplní kontakty z veřejných zdrojů.', 'Call lists for reaching companies. AI rates the company website, writes an assessment and one line for the salesperson, and adds contacts from public sources.'))],
         link=(('CLARIX CRM a řešení ALL IN ONE', 'CLARIX CRM and the ALL IN ONE solution'), 'all-in-one.html')),
    dict(id='hlas', kick=('04 / Hlasové AI', '04 / Voice AI'), dev=True,
         h=('Hlasoví AI asistenti na míru', 'Custom voice AI assistants'),
         intro=('Asistent, který česky telefonuje a kvalifikuje zájemce. Postavený na platformě ElevenLabs.', 'An assistant that makes phone calls in Czech and qualifies leads. Built on the ElevenLabs platform.'),
         note=('Ve vývoji a testování. Zatím neběží v ostrém provozu.', 'In development and testing. Not yet in live operation.'),
         items=[(('Kvalifikace po telefonu', 'Qualification by phone'), ('Hovor vede podle metodiky: úvod, kvalifikační kritéria, námitky, ukončení. Výsledek a hodnocení hovoru zapíše do CRM.', 'Runs the call by a method: opening, qualification criteria, objections, closing. Writes the outcome and call rating to the CRM.')),
                (('Příručka ke každému projektu', 'A handbook for every project'), ('Fakta, rizika, desítky námitek a scénářů hovoru.', 'Facts, risks, dozens of objections and call scenarios.')),
                (('Přirozený hovor', 'Natural conversation'), ('Pauzy a ticho, nechá člověka domluvit, reaguje na přerušení, okolní ruch, náladu i situaci volaného a nabídne konkrétní čas zavolání.', 'Pauses and silence, lets people finish, reacts to interruptions, background noise, mood and the caller’s situation, and offers a specific time to call back.')),
                (('Správná výslovnost', 'Correct pronunciation'), ('Čísla, částky, data i e-maily.', 'Numbers, amounts, dates and e-mail addresses.')),
                (('Poctivě', 'Honest'), ('Na otázku „jste robot?“ se představí jako AI asistent.', 'Asked “are you a robot?”, it introduces itself as an AI assistant.')),
                (('Citlivé situace', 'Sensitive situations'), ('Neradí, nehodnotí vhodnost investice a nedá se přemluvit k porušení pravidel.', 'It gives no advice, does not judge whether an investment is suitable and cannot be talked into breaking the rules.')),
                (('Navazuje', 'Next'), ('Návrh telefonní ústředny pro příjem a směrování hovorů. Chat s Callbotem přímo v CLARIX CRM.', 'A phone switchboard design for receiving and routing calls. Chat with the Callbot right inside CLARIX CRM.'))],
         extra='tests'),
    dict(id='podpis', kick=('05 / Elektronický podpis', '05 / Electronic signature'), dev=True,
         h=('Podpis smlouvy v mobilu', 'Contract signing on a phone'),
         intro=('Modul CLARIX CRM pro prodej po telefonu.', 'A CLARIX CRM module for selling over the phone.'),
         note=('Ve vývoji. Právní stránku ověřuje právník.', 'In development. The legal side is being reviewed by a lawyer.'),
         items=[(('Smlouva sama', 'The contract writes itself'), ('Vygeneruje se z údajů klienta.', 'Generated from the client’s details.')),
                (('Podpis', 'Signature'), ('V mobilu SMS kódem nebo prstem. Zapečetěné PDF a auditní protokol.', 'On a phone with an SMS code or a finger. A sealed PDF and an audit trail.')),
                (('Ověření totožnosti', 'Identity check'), ('Dokladem, volitelně přes Bank iD.', 'With an ID document, optionally via Bank iD.')),
                (('Platba a napojení', 'Payment and integration'), ('Platba QR kódem z vlastního účtu klienta, e-mail se smlouvou klientovi, zápis do CRM a napojení na další CRM přes API, například Raynet.', 'QR payment from the client’s own account, the contract e-mailed to the client, a CRM record and API integration with other CRMs such as Raynet.'))],
         extra='sign'),
    dict(id='weby', kick=('06 / Weby', '06 / Websites'),
         h=('Weby nové generace', 'Next-generation websites'),
         intro=('Rychlé weby připravené na vyhledávače i AI asistenty.', 'Fast websites ready for search engines and AI assistants.'),
         items=[(('Moderní, rychlé, mobilní weby', 'Modern, fast, mobile websites'), ('UX/UI design.', 'UX/UI design.')),
                (('Technické SEO a AI vyhledávání', 'Technical SEO and AI search'), ('Příprava na Google AI odpovědi, ChatGPT a další.', 'Ready for Google AI answers, ChatGPT and others.')),
                (('Landing pages pro kampaně', 'Campaign landing pages'), ('Napojené na měření a CRM.', 'Connected to tracking and the CRM.')),
                (('Analýza chování návštěvníků', 'Visitor behaviour analysis'), ('Jen se souhlasem s cookies, v souladu s GDPR.', 'Only with cookie consent, in line with GDPR.'))],
         link=(('Weby nové generace podrobně', 'Next-generation websites in detail'), 'weby-nove-generace.html')),
    dict(id='software', kick=('07 / Software', '07 / Software'),
         h=('Aplikace a software na míru', 'Custom apps and software'),
         intro=('Pro střední a velké firmy i startupy. Od nápadu přes návrh rychle k první betaverzi.', 'For mid-sized and large companies as well as startups. From idea through design to a first beta, fast.'),
         items=[(('Webové a mobilní aplikace', 'Web and mobile apps'), ('iOS i Android. Napojení na existující systémy, škálovatelná a bezpečná architektura.', 'iOS and Android. Integration with existing systems, scalable and secure architecture.')),
                (('CRM a firemní systémy', 'CRM and business systems'), ('Na míru, od analýzy po školení a podporu.', 'Custom-built, from analysis to training and support.')),
                (('Monitorovací software', 'Monitoring software'), ('Hlídání provozu, systémů, zakázek, trhu a konkurence.', 'Watching operations, systems, orders, the market and competitors.')),
                (('Hlídání firem z veřejných zdrojů', 'Company monitoring from public sources'), ('Obchodní rejstřík, insolvence, exekuce, emise dluhopisů. S upozorněním na změny.', 'Commercial register, insolvency, enforcement, bond issues. With alerts on changes.'))],
         extra='process',
         link=(('Vlastní produkty v Projektech a referencích', 'Our own products in Projects and references'), 'pripadove-studie.html')),
]


def flow(steps, cls=''):
    return f'<ol class="flowl {cls}">' + ''.join(f'<li><span class="flowl__n">0{i + 1}</span><span class="flowl__t">{t(s)}</span></li>' for i, s in enumerate(steps)) + '</ol>'


def extra(kind):
    if kind == 'meta':
        f = flow([('Kontakt', 'Contact'), ('Kvalifikovaný', 'Qualified'), ('Zákazník', 'Customer'), ('Zpět do Mety', 'Back to Meta')], 'flowl--loop')
        rules = ''.join(f'<div class="rule"><span class="rule__i">{i}</span><span class="rule__t">{t(x)}</span></div>' for i, x in
                        [('✅', ('V pořádku', 'OK')), ('⚠️', ('Pozor', 'Caution')), ('🛑', ('Stop', 'Stop'))])
        return (f'<div class="xbox rv"><p class="xbox__k">{t(("Napojení CRM na Metu", "CRM to Meta"))}</p>{f}'
                f'<p class="xbox__p">{t(("Kvalita leadů se z CRM vrací do Mety, aby se reklama učila na skutečné zákazníky, ne na formuláře.", "Lead quality flows from the CRM back to Meta, so ads learn from real customers, not from forms."))}</p></div>'
                f'<div class="xbox rv"><p class="xbox__k">{t(("Kontrola pravidel Mety u každé reklamy", "Meta policy check on every ad"))}</p><div class="rules">{rules}</div>'
                f'<p class="xbox__p">{t(("I v regulovaných oborech, jako jsou finance a investice. Bez slibů výsledků.", "Including regulated fields such as finance and investment. No promised results."))}</p></div>')
    if kind == 'formats':
        fm = ''.join(f'<div class="fmt"><i style="aspect-ratio:{r}"></i><span>{r.replace("/", ":")}</span></div>' for r in ('4/5', '1/1', '9/16'))
        return f'<div class="xbox xbox--fmt rv"><p class="xbox__k">{t(("Formáty", "Formats"))}</p><div class="fmts">{fm}</div></div>'
    if kind == 'tests':
        return (f'<div class="xbox xbox--stat rv"><strong class="xbox__big">49</strong><p class="xbox__p">{t(("testů kontroly kvality: tvrdá pravidla, kvalita hovoru a simulace s různými typy volaných. Měříme před úpravou a po ní.", "quality-control tests: hard rules, call quality and simulations with different types of callers. Measured before and after each change."))}</p></div>')
    if kind == 'sign':
        f = flow([('Obchodník klikne „Nová investice“', 'Salesperson clicks “New investment”'), ('Klient dostane SMS', 'Client gets an SMS'),
                  ('Podepíše a zaplatí', 'Signs and pays'), ('Smlouva v e-mailu a v CRM', 'Contract by e-mail and in the CRM')])
        return f'<div class="xbox rv"><p class="xbox__k">{t(("Scénář prodeje po telefonu · cíl: hotovo do 15 minut", "Phone sales scenario · goal: done within 15 minutes"))}</p>{f}</div>'
    if kind == 'process':
        f = flow([('Analýza', 'Analysis'), ('Návrh', 'Design'), ('Vývoj', 'Development'), ('Zavedení', 'Rollout'), ('Školení a podpora', 'Training and support')])
        return f'<div class="xbox rv"><p class="xbox__k">{t(("CRM a firemní systémy na míru", "Custom CRM and business systems"))}</p>{f}</div>'
    return ''


def build(hero, contact, shell):
    EN.clear()
    idx = ''.join(f'<a href="#{a["id"]}"><span>0{i + 1}</span><span class="svcidx__t">{t(a["h"])}</span></a>' for i, a in enumerate(AREAS))
    lead = ('Reklama na Metě, kreativa, leady a CRM, hlasoví AI asistenti, elektronický podpis smluv, weby a aplikace na míru. Navrhneme, postavíme, napojíme a měříme.',
            'Meta ads, creative, leads and CRM, custom voice AI assistants, electronic contract signing, websites and custom software. We design, build, connect and measure.')
    t(lead); t(('Co děláme', 'What we do')); t(('Sedm oblastí. Jeden tým.', 'Seven areas. One team.'))
    t(('Domluvte si nezávaznou konzultaci', 'Book a free consultation'))
    body = hero('Co děláme', 'Sedm oblastí. Jeden tým.', [lead[0]],
                [('Domluvte si nezávaznou konzultaci', '#kontakt'), ('Projekty a reference', 'pripadove-studie.html')],
                f'<nav class="svcidx" aria-label="Oblasti">{idx}</nav>')
    for a in AREAS:
        items = ''.join(f'<li class="blist__i rv"><span class="blist__n">0{j + 1}</span><h3>{t(h)}</h3><p>{t(p)}</p></li>' for j, (h, p) in enumerate(a['items']))
        dev = f'<span class="devtag">{t(("Ve vývoji", "In development"))}</span>' if a.get('dev') else ''
        note = f'<p class="sec__note">{t(a["note"])}</p>' if a.get('note') else ''
        if a.get('link'): EN[a['link'][0][0] + ' ↗'] = a['link'][0][1] + ' ↗'
        link = f'<a class="lnk" href="{a["link"][1]}">{t(a["link"][0])} <i>↗</i></a>' if a.get('link') else ''
        body += (f'\n<section class="sec sec--svc" id="{a["id"]}"><div class="sec__head"><p class="label sec__k">{t(a["kick"])}</p>{dev}'
                 f'<h2 class="sec__t rv">{t(a["h"])}</h2><div class="sec__intro rv"><p>{t(a["intro"])}</p>{note}</div>{link}</div>'
                 f'<div class="sec__body"><ol class="blist">{items}</ol>{extra(a.get("extra", ""))}</div></section>')
    ct, cl = ('Domluvte si nezávaznou konzultaci.', 'Book a free consultation.'), ('Projdeme, co potřebujete, a navrhneme řešení, časový rámec a další postup.', 'We go through what you need and propose a solution, a timeline and next steps.')
    t(ct); t(cl)
    body += contact(ct[0], cl[0])
    return shell('sluzby.html', 'Služby · CLARIX', lead[0][:155], body, 'p1'), dict(EN)
