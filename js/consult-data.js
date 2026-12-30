/* Consulenze content — options, labels and copy taken from consulenze.html (main @ 198c404). */
window.CONSULT_DATA = (function () {
  const DEF = 'Da definire insieme';
  const o = (value, icon, label, small) => ({ value, icon, label: label || value, small });
  const CATEGORIES = [
    o('Comune', 'fa-solid fa-landmark'), o('Associazione', 'fa-solid fa-people-group'), o('Evento', 'fa-solid fa-calendar-days'),
    o('Evento Culturale', 'fa-solid fa-masks-theater'), o('B&B', 'fa-solid fa-mug-saucer'), o('Hotel', 'fa-solid fa-hotel'),
    o('Affittacamere', 'fa-solid fa-key'), o('Associazione sportiva', 'fa-solid fa-medal'), o('Agenzia di viaggi', 'fa-solid fa-plane-departure'),
    o('Attività di edilizia', 'fa-solid fa-helmet-safety'), o('Ristorazione', 'fa-solid fa-utensils'), o('Ristorante', 'fa-solid fa-bowl-food'),
  ];
  const SERVICES = [
    o('Video', 'fa-solid fa-video', 'Video', 'Reel, spot, aftermovie.'),
    o('Photo', 'fa-solid fa-camera', 'Photo', 'Interni, eventi, dettagli.'),
    o('Website', 'fa-solid fa-display', 'Website', 'Sito, richieste, booking.'),
    o('Brand Identity', 'fa-solid fa-fingerprint', 'Brand Identity', 'Direzione visiva completa.'),
    o('Logo', 'fa-solid fa-pen-nib', 'Logo', 'Segno e sistema base.'),
    o('Social Media Management', 'fa-solid fa-hashtag', 'Social Media Management', 'Piano, contenuti, gestione.'),
    Object.assign(o('Guidami / proposta Conler', 'fa-solid fa-compass', 'Guidami / proposta Conler', 'Se vuoi che definiamo noi la direzione.'), { hideAssoc: true }),
    Object.assign(o('Non sappiamo ancora cosa ci serve', 'fa-solid fa-compass', 'Non sappiamo ancora cosa ci serve', 'Raccontateci la vostra esigenza. Individueremo insieme i servizi più adatti.'), { onlyAssoc: true }),
  ];
  const GOALS = [
    o('Aumentare prenotazioni', 'fa-solid fa-calendar-check'), o('Promuovere un evento', 'fa-solid fa-bullhorn'), o('Lanciare un nuovo brand', 'fa-solid fa-rocket'),
    o('Migliorare presenza online', 'fa-solid fa-chart-line'), o('Vendere di più', 'fa-solid fa-bag-shopping'), o('Raccontare una storia', 'fa-solid fa-book-open'),
  ];
  const ASSOC_GOALS = [
    o("Far conoscere l'associazione", 'fa-solid fa-bullhorn'), o('Promuovere un evento o una manifestazione', 'fa-solid fa-calendar-days'),
    o('Coinvolgere nuovi soci e volontari', 'fa-solid fa-user-plus'), o('Valorizzare il territorio e le tradizioni', 'fa-solid fa-map-location-dot'),
    o('Presentare progetti a enti e finanziatori', 'fa-solid fa-file-signature'), o('Raccontare la nostra storia', 'fa-solid fa-book-open'),
  ];
  const TIMELINE = [
    o('Il prima possibile', 'fa-solid fa-bolt'), o('Entro 1 mese', 'fa-regular fa-calendar'), o('1-3 mesi', 'fa-solid fa-calendar-days'), o('Flessibile', 'fa-solid fa-water'),
    Object.assign(o('Per una data o un evento specifico', 'fa-solid fa-calendar-check'), { onlyAssoc: true }),
  ];
  const MATERIALS = [
    o('Logo esistente', 'fa-solid fa-pen-nib', 'Ho già un logo'), o('Foto/video esistenti', 'fa-solid fa-images', 'Ho foto o video'),
    o('Colori o brand esistenti', 'fa-solid fa-palette', 'Ho colori o brand'), o('Sito web esistente', 'fa-solid fa-globe', 'Ho già un sito'),
    o('Ho qualcosa ma voglio cambiarlo o sentire una proposta', 'fa-solid fa-comments', 'Ho qualcosa, ma voglio cambiarlo o sentire una proposta'),
    o('Parto da zero', 'fa-regular fa-circle', 'Parto da zero'),
  ];
  const MATERIALS_ASSOC_LABELS = {
    'Logo esistente': 'Abbiamo già un logo', 'Foto/video esistenti': 'Abbiamo foto o video', 'Colori o brand esistenti': 'Abbiamo colori o brand',
    'Sito web esistente': 'Abbiamo già un sito', 'Ho qualcosa ma voglio cambiarlo o sentire una proposta': 'Abbiamo qualcosa, ma vogliamo cambiarlo o sentire una proposta', 'Parto da zero': 'Partiamo da zero',
  };
  const ASSOC = {
    form: [o('Associazione ordinaria / culturale', 'fa-solid fa-scroll'), o('Associazione di Promozione Sociale (APS)', 'fa-solid fa-people-group'), o('Organizzazione di Volontariato (ODV)', 'fa-solid fa-hand-holding-heart'), o('Altra forma', 'fa-solid fa-ellipsis'), o('Non lo so', 'fa-solid fa-circle-question')],
    runts: [o('Sì', 'fa-solid fa-circle-check'), o('No', 'fa-solid fa-circle-xmark'), o('Iscrizione in corso', 'fa-solid fa-hourglass-half')],
    runtsSezioni: ['APS', 'ODV', 'Altri ETS', 'Non lo so'],
    role: [o('Presidente / rappresentante legale', 'fa-solid fa-user-tie'), o('Vicepresidente', 'fa-solid fa-user-group'), o('Membro del direttivo', 'fa-solid fa-clipboard-list'), o('Socio / volontario', 'fa-solid fa-hand-holding-heart'), o('Responsabile comunicazione', 'fa-solid fa-bullhorn'), o('Altro', 'fa-solid fa-ellipsis')],
    ambiti: [o('Cultura e tradizioni', 'fa-solid fa-book-open'), o('Eventi e manifestazioni', 'fa-solid fa-calendar-days'), o('Turismo e territorio', 'fa-solid fa-map-location-dot'), o('Attività sociali', 'fa-solid fa-hand-holding-heart'), o('Formazione', 'fa-solid fa-graduation-cap'), o('Sport e benessere', 'fa-solid fa-person-running'), o('Arte e creatività', 'fa-solid fa-palette'), o('Altro', 'fa-solid fa-ellipsis')],
    targets: [o('Comunità locale', 'fa-solid fa-people-roof'), o('Giovani', 'fa-solid fa-user-group'), o('Famiglie e bambini', 'fa-solid fa-children'), o('Terza età', 'fa-solid fa-person-cane'), o('Turisti e visitatori', 'fa-solid fa-suitcase-rolling'), o('Imprese e professionisti', 'fa-solid fa-briefcase'), o('Pubblico culturale', 'fa-solid fa-masks-theater'), o('Pubblico generico', 'fa-solid fa-users')],
    territorio: [o('Comunale / locale', 'fa-solid fa-location-dot'), o('Regionale', 'fa-solid fa-map'), o('Nazionale', 'fa-solid fa-flag'), o('Internazionale', 'fa-solid fa-earth-europe')],
    size: [o('1–5', 'fa-solid fa-user'), o('6–10', 'fa-solid fa-user-group'), o('11–20', 'fa-solid fa-users'), o('Oltre 20', 'fa-solid fa-people-group'), o('Variabile in base ai progetti', 'fa-solid fa-shuffle')],
    frequency: [o("Regolarmente durante l'anno", 'fa-solid fa-rotate'), o('Mensilmente', 'fa-solid fa-calendar-days'), o("Alcune volte all'anno", 'fa-solid fa-calendar-check'), o('Una manifestazione principale all\'anno', 'fa-solid fa-star'), o('Stiamo iniziando', 'fa-solid fa-seedling')],
    pain: [o("Far conoscere l'associazione", 'fa-solid fa-bullhorn'), o('Raggiungere nuovi partecipanti', 'fa-solid fa-user-plus'), o('Comunicare eventi e iniziative', 'fa-solid fa-calendar-check'), o("Avere un'identità visiva riconoscibile", 'fa-solid fa-pen-nib'), o('Gestire la comunicazione digitale', 'fa-solid fa-hashtag'), o('Presentare i progetti a enti e finanziatori', 'fa-solid fa-file-signature'), o('Non sappiamo ancora quali siano le priorità', 'fa-solid fa-circle-question')],
    destination: [o("All'associazione nel suo complesso", 'fa-solid fa-people-group'), o('A un evento o una manifestazione', 'fa-solid fa-calendar-days'), o("A un progetto o un'iniziativa specifica", 'fa-solid fa-bullseye'), o("A più attività dell'associazione", 'fa-solid fa-layer-group'), o('Da definire insieme', 'fa-solid fa-compass')],
    funding: [o("Fondi propri dell'associazione", 'fa-solid fa-piggy-bank'), o('Contributo o finanziamento pubblico', 'fa-solid fa-landmark'), o('Sponsorizzazioni private', 'fa-solid fa-handshake'), o('Combinazione di più fonti', 'fa-solid fa-layer-group'), o('Finanziamento ancora da definire', 'fa-solid fa-circle-question')],
    approval: [o('Sì, è stato approvato', 'fa-solid fa-circle-check'), o('Abbiamo presentato domanda', 'fa-solid fa-paper-plane'), o('Stiamo preparando la candidatura', 'fa-solid fa-file-signature'), o('Non lo sappiamo ancora', 'fa-solid fa-circle-question')],
  };
  const DETAILS = {
    websiteBooking: [o('Prenotazione diretta', 'fa-solid fa-calendar-check'), o('Richiesta prima di confermare', 'fa-solid fa-comment-dots', 'Su richiesta'), o('Lo scegliamo insieme', 'fa-solid fa-handshake')],
    eventType: [o('Concerto / Festival', 'fa-solid fa-music'), o('Evento culturale', 'fa-solid fa-masks-theater'), o('Evento sportivo', 'fa-solid fa-medal'), o('Altro', 'fa-solid fa-pen')],
    comuneFocus: [o('Turismo e territorio', 'fa-solid fa-map-location-dot'), o('Evento / manifestazione', 'fa-solid fa-calendar-days'), o('Comunicazione istituzionale', 'fa-solid fa-landmark'), o('Lo scegliamo insieme', 'fa-solid fa-handshake')],
    videoType: [o('Reel / social', 'fa-solid fa-mobile-screen'), o('Aftermovie', 'fa-solid fa-film'), o('Spot promozionale', 'fa-solid fa-bullhorn'), o('Carta bianca', 'fa-solid fa-wand-magic-sparkles')],
    socialMode: [o('Gestione completa', 'fa-solid fa-calendar-check'), o('Solo contenuti', 'fa-solid fa-photo-film'), o('Piano editoriale', 'fa-solid fa-list-check'), o('Ne parliamo più avanti', 'fa-regular fa-comments')],
    serviceDirection: [o('Ho idee precise', 'fa-solid fa-thumbtack'), o('Carta bianca', 'fa-solid fa-wand-magic-sparkles'), o('Lo scegliamo insieme', 'fa-solid fa-handshake'), o('Ne parliamo più avanti', 'fa-regular fa-comments')],
  };

  /* Associazione — "Dettagli servizi": one section per selected service (ACC_SECTIONS) */
  const Q = (id, label, type, opts, x) => Object.assign({ id, label, type, opts: opts || [] }, x || {});
  const NOTE = (id, text, showIf) => ({ id, type: 'note', label: text, opts: [], showIf });
  const ACC_SECTIONS = [
    { id: 'video', service: 'Video', title: 'Video', intro: 'Raccontateci che tipo di produzione video immaginate per la vostra associazione.', qs: [
      Q('v_type', 'Che tipo di video vorreste realizzare?', 'multi', ['Reel e contenuti social', 'Aftermovie di eventi', 'Spot promozionale', "Video istituzionale dell'associazione", 'Documentario o racconto del territorio', 'Interviste e testimonianze', DEF], { s: 'Tipo' }),
      Q('v_dest', 'Qual è la destinazione principale dei video?', 'multi', ['Social media', 'Sito web', 'Promozione di eventi', 'Presentazioni a enti e finanziatori', 'Proiezioni durante manifestazioni', 'Archivio e documentazione'], { s: 'Destinazione' }),
      Q('v_count', 'Quanti video prevedete di realizzare?', 'single', ['Un video', '2–3 video', '4–6 video', 'Produzione continuativa', DEF], { s: 'Quantità' }),
      Q('v_where', 'Dove dovranno essere effettuate le riprese?', 'single', ["In un'unica location", 'In più location', 'Durante un evento', DEF], { s: 'Location riprese' }),
      Q('v_dateq', 'Avete già una data prevista per le riprese?', 'single', ['Sì', 'No', DEF], { s: 'Data riprese prevista' }),
      Q('v_date', 'Data prevista per le riprese', 'date', [], { s: 'Data riprese', showIf: a => a.v_dateq === 'Sì' }),
    ] },
    { id: 'photo', service: 'Photo', title: 'Photo', intro: 'Definiamo cosa raccontare attraverso la fotografia.', qs: [
      Q('p_what', 'Cosa vorreste fotografare?', 'multi', ['Eventi e manifestazioni', 'Attività e laboratori', 'Persone, soci e volontari', 'Luoghi e territorio', 'Ritratti istituzionali', 'Materiali e prodotti', DEF], { s: 'Soggetti' }),
      Q('p_use', 'A cosa serviranno principalmente le fotografie?', 'multi', ['Social media', 'Sito web', 'Locandine e materiali promozionali', 'Comunicazione istituzionale', "Archivio dell'associazione", 'Stampa e pubblicazioni'], { s: 'Uso' }),
      Q('p_days', 'Quante giornate di shooting prevedete?', 'single', ['Mezza giornata', 'Una giornata', '2–3 giornate', 'Più di 3 giornate', 'Produzione continuativa', DEF], { s: 'Giornate' }),
      Q('p_where', 'Dove si svolgerà lo shooting?', 'single', ["Sede dell'associazione", 'Evento o manifestazione', 'Location esterne', 'Più location', DEF], { s: 'Location shooting', showIf: (a, has) => !has('Video') }),
      NOTE('p_note', 'La location indicata nella sezione Video vale anche per lo shooting fotografico: la produzione è coordinata.', (a, has) => has('Video')),
    ] },
    { id: 'website', service: 'Website', title: 'Website', intro: 'Definiamo struttura, funzionalità e gestione del sito.', qs: [
      Q('w_has', 'Avete già un sito web?', 'single', ['No, partiamo da zero', 'Sì, vogliamo rinnovarlo', 'Sì, vogliamo aggiungere funzionalità', 'Non sappiamo ancora'], { s: 'Sito attuale' }),
      Q('w_url', "Qual è l'indirizzo del sito attuale?", 'url', [], { s: 'URL', showIf: a => String(a.w_has || '').startsWith('Sì') }),
      Q('w_goal', 'A cosa servirà principalmente il sito?', 'multi', ["Presentare l'associazione", 'Promuovere eventi e manifestazioni', 'Valorizzare il territorio e le tradizioni', 'Raccontare progetti e iniziative', 'Coinvolgere nuovi soci e volontari', 'Informare la comunità', 'Altro'], { s: 'Scopi', other: 'Altro' }),
      Q('w_feat', 'Quali funzionalità vorreste integrare?', 'multi', ['Calendario eventi', 'Iscrizioni a eventi e attività', 'Tesseramento online', 'Donazioni online', 'News e aggiornamenti', 'Archivio fotografico e video', 'Area documenti e rendicontazione', 'Vendita biglietti o prodotti', 'Modulo contatti', DEF], { s: 'Funzionalità' }),
      Q('w_s_iscr', 'Le iscrizioni saranno gratuite, a pagamento o entrambe?', 'single', ['Gratuite', 'A pagamento', 'Entrambe'], { s: 'Iscrizioni', showIf: a => (a.w_feat || []).includes('Iscrizioni a eventi e attività') }),
      Q('w_s_tess', 'Serve solo la richiesta di adesione oppure anche il pagamento della quota?', 'single', ['Solo richiesta di adesione', 'Anche pagamento della quota'], { s: 'Tesseramento', showIf: a => (a.w_feat || []).includes('Tesseramento online') }),
      Q('w_s_don', 'Volete ricevere donazioni direttamente attraverso il sito?', 'single', ['Sì', 'No', 'Da valutare'], { s: 'Donazioni', showIf: a => (a.w_feat || []).includes('Donazioni online') }),
      Q('w_s_tick', 'I biglietti saranno gratuiti, a pagamento o entrambi?', 'single', ['Gratuiti', 'A pagamento', 'Entrambi'], { s: 'Biglietteria', showIf: a => (a.w_feat || []).includes('Vendita biglietti o prodotti') }),
      Q('w_s_news', 'Con quale frequenza prevedete di pubblicare nuovi contenuti?', 'single', ['Settimanalmente', 'Mensilmente', 'In occasione di eventi', 'Da definire'], { s: 'Frequenza news', showIf: a => (a.w_feat || []).includes('News e aggiornamenti') }),
      Q('w_shoot', 'Quale tipo di shooting servirà per il sito?', 'multi', ["Fotografie dell'associazione", 'Reportage di eventi', 'Ritratti di soci e volontari', 'Fotografie di attività e laboratori', 'Fotografie del territorio', 'Produzione video', DEF], { s: 'Shooting per il sito', showIf: (a, has) => !has('Photo') && !has('Video') }),
      NOTE('w_note1', 'I contenuti fotografici e video vengono realizzati esclusivamente da CONLER.', () => true),
      NOTE('w_note2', 'Lo shooting per il sito è coordinato con le sezioni Photo/Video e conteggiato una sola volta.', (a, has) => has('Photo') || has('Video')),
      Q('w_lang', 'In quali lingue dovrà essere disponibile il sito?', 'multi', ['Italiano', 'Inglese', 'Sardo', 'Francese', 'Tedesco', 'Spagnolo', 'Altre lingue'], { s: 'Lingue', other: 'Altre lingue' }),
      Q('w_freq', 'Con quale frequenza prevedete di aggiornare il sito?', 'single', ['Più volte alla settimana', 'Settimanalmente', 'Mensilmente', 'In occasione di eventi', 'Solo quando necessario', DEF], { s: 'Aggiornamenti' }),
      NOTE('w_note3', 'Gestione e manutenzione del sito sono affidate esclusivamente a CONLER.', () => true),
    ] },
    { id: 'brand', service: 'Brand Identity', title: 'Brand Identity', intro: "Costruiamo un'identità riconoscibile e coerente con la vostra associazione.", qs: [
      Q('b_start', 'Da quale situazione partite?', 'single', ['Non abbiamo un\'identità visiva', 'Abbiamo un\'identità, ma vogliamo rinnovarla', 'Abbiamo alcuni elementi grafici, ma manca un sistema coerente', DEF], { s: 'Punto di partenza' }),
      Q('b_dest', "A cosa sarà destinata l'identità visiva?", 'single', ["All'associazione nel suo complesso", 'A un evento o una manifestazione', 'A un progetto specifico', "All'associazione e alle sue iniziative", DEF], { s: 'Destinazione' }),
      Q('b_apps', 'Quali applicazioni vi servono?', 'multi', ['Social media', 'Locandine e manifesti', 'Brochure e pubblicazioni', 'Materiali per eventi', 'Documenti istituzionali', 'Sito web', 'Merchandise e abbigliamento', 'Segnaletica e allestimenti', DEF], { s: 'Applicazioni' }),
      Q('b_dir', 'Quale direzione vorreste intraprendere?', 'single', ["Mantenere un legame con l'identità attuale", "Costruire un'identità completamente nuova", 'Esplorare più direzioni creative', 'Affidarci alla proposta CONLER'], { s: 'Direzione' }),
    ] },
    { id: 'logo', service: 'Logo', title: 'Logo', intro: 'Definiamo le esigenze per il segno distintivo della vostra associazione.', qs: [
      NOTE('l_note', "Con Brand Identity e Logo insieme il logo è parte del sistema di identità: nel riepilogo è un unico progetto.", (a, has) => has('Brand Identity')),
      Q('l_need', 'Di cosa avete bisogno?', 'single', ['Creare un logo da zero', 'Rinnovare il logo esistente', 'Migliorare o sistemare il logo attuale', DEF], { s: 'Esigenza' }),
      Q('l_dest', 'A cosa sarà destinato il logo?', 'single', ["All'associazione", 'A un evento o una manifestazione', 'A un progetto specifico', DEF], { s: 'Destinazione', showIf: (a, has) => !has('Brand Identity') }),
      Q('l_where', 'Dove verrà utilizzato principalmente?', 'multi', ['Social media', 'Sito web', 'Locandine e manifesti', 'Documenti ufficiali', 'Abbigliamento e merchandise', 'Insegne e allestimenti', 'Materiale corporate', DEF], { s: 'Utilizzo' }),
      Q('l_idea', 'Avete già uno stile visivo in mente?', 'single', ['Sì, abbiamo una direzione precisa', 'Abbiamo qualche riferimento', 'No, vorremmo una proposta creativa', DEF], { s: 'Stile visivo' }),
    ] },
    { id: 'social', service: 'Social Media Management', title: 'Social Media Management', intro: 'Definiamo il tipo di supporto e la continuità della comunicazione.', qs: [
      Q('s_support', 'Di quale supporto avete bisogno?', 'single', ['Gestione completa dei social', 'Produzione di contenuti fotografici e video', 'Strategia e piano editoriale', 'Comunicazione di un evento specifico', DEF], { s: 'Supporto' }),
      Q('s_plat', 'Su quali piattaforme volete comunicare?', 'multi', ['Instagram', 'Facebook', 'TikTok', 'LinkedIn', 'YouTube', DEF], { s: 'Piattaforme' }),
      Q('s_now', 'Qual è la situazione attuale dei vostri social?', 'single', ['Non abbiamo ancora profili', 'Abbiamo profili, ma pubblichiamo raramente', 'Pubblichiamo regolarmente', 'Abbiamo una gestione attiva, ma vogliamo migliorarla'], { s: 'Situazione attuale' }),
      Q('s_dur', 'Per quanto tempo prevedete di aver bisogno del servizio?', 'single', ['Per un evento o una campagna', '1–3 mesi', '3–6 mesi', 'Gestione continuativa', DEF], { s: 'Durata' }),
      NOTE('s_note', 'Tutta la produzione fotografica e video prevista dal servizio viene gestita da CONLER.', () => true),
    ] },
    { id: 'guide', service: 'Non sappiamo ancora cosa ci serve', title: 'Guidami / proposta CONLER', intro: 'Non avete ancora individuato i servizi più adatti? Partiamo dalle vostre esigenze.', qs: [
      Q('g_sit', 'Quale situazione descrive meglio la vostra associazione?', 'single', ['Stiamo iniziando e dobbiamo costruire la nostra comunicazione', 'Abbiamo già una comunicazione, ma vogliamo migliorarla', 'Abbiamo un nuovo progetto da lanciare', 'Dobbiamo promuovere un evento', 'Vorremmo rinnovare la nostra immagine', 'Non sappiamo ancora da dove iniziare'], { s: 'Situazione' }),
      Q('g_need', 'Qual è la vostra esigenza principale?', 'multi', ['Essere più riconoscibili', 'Raggiungere più persone', 'Comunicare meglio le nostre attività', 'Presentarci in modo più professionale', 'Promuovere un progetto specifico', 'Costruire una strategia di comunicazione', DEF], { s: 'Esigenza' }),
      Q('g_dir', 'Quanto volete partecipare alla direzione creativa?', 'single', ['Abbiamo idee precise', 'Abbiamo alcuni riferimenti, ma siamo aperti a proposte', 'Preferiamo lasciare carta bianca a CONLER', 'Vogliamo costruire la direzione insieme'], { s: 'Direzione creativa' }),
      Q('g_free', "C'è qualcosa che vorreste raccontarci prima di iniziare? (facoltativo)", 'textarea', [], { s: 'Note' }),
    ] },
  ];
  ACC_SECTIONS.forEach(sec => {
    const out = [];
    sec.qs.forEach(q => {
      out.push(q);
      if (q.other) out.push(Q(q.id + '_other', 'Specificare', 'text', [], { s: q.s + ' (altro)', showIf: a => (a[q.id] || []).includes(q.other) }));
    });
    sec.qs = out;
  });
  const DEFER_IDS = new Set(['video', 'photo', 'website', 'brand', 'logo', 'social']);

  return { DEF, CATEGORIES, SERVICES, GOALS, ASSOC_GOALS, TIMELINE, MATERIALS, MATERIALS_ASSOC_LABELS, ASSOC, DETAILS, ACC_SECTIONS, DEFER_IDS };
})();
