/* ============================================================
   categories-modal.js — Click any topic row in the Categories
   scene to open a slide-in panel listing 10 essential film
   festivals in that category. Esc / backdrop / X to close.
   ============================================================ */
(function () {
  // Curated picks. Order = essential / canonical first.
  // Each entry: name, loc (city / country), year (founded), note.
  const PICKS = {
    'short films': [
      { name: 'Clermont-Ferrand',          loc: 'France',           year: 1979, note: 'The Cannes of short film. ~3,500 submissions, ~150,000 attendees.' },
      { name: 'Oberhausen',                loc: 'Germany',          year: 1954, note: 'International Short Film Festival. Oldest short festival; site of the 1962 Oberhausen Manifesto.' },
      { name: 'Tampere Film Festival',     loc: 'Finland',          year: 1969, note: 'Nordic short-film flagship. Documentary, fiction & animation.' },
      { name: 'Aspen Shortsfest',          loc: 'Colorado · USA',   year: 1991, note: 'Oscar-qualifying. Sundance-adjacent prestige in the mountains.' },
      { name: 'Palm Springs ShortFest',    loc: 'California · USA', year: 1995, note: 'Largest North-American short fest. Oscar-qualifying.' },
      { name: 'Vila do Conde',             loc: 'Portugal',         year: 1993, note: 'Atlantic-coast festival prized for fiction & experimental shorts.' },
      { name: 'Encounters',                loc: 'Bristol · UK',     year: 1995, note: 'UK\u2019s premier short & animation festival. BAFTA-qualifying.' },
      { name: 'Locarno · Pardi di Domani', loc: 'Switzerland',      year: 1991, note: 'Discovery competition for first-time short-film auteurs.' },
      { name: 'Curtas Vila do Conde · Direct',   loc: 'Brazil',     year: 1990, note: 'S\u00e3o Paulo Curta Cinema. Latin-American short showcase.' },
      { name: 'Interfilm Berlin',          loc: 'Germany',          year: 1982, note: 'November short-film festival. 6,000+ submissions yearly.' },
    ],
    'documentary': [
      { name: 'IDFA',                      loc: 'Amsterdam · NL',   year: 1988, note: 'International Documentary Film Festival Amsterdam. The world\u2019s biggest doc fest.' },
      { name: 'CPH:DOX',                   loc: 'Copenhagen · DK',  year: 2003, note: 'Boundary-pushing programming + DOX:AWARD. Industry powerhouse.' },
      { name: 'Sheffield DocFest',         loc: 'UK',               year: 1994, note: 'Europe\u2019s leading factual marketplace + festival.' },
      { name: 'Hot Docs',                  loc: 'Toronto · CA',     year: 1993, note: 'North America\u2019s largest documentary festival.' },
      { name: 'Visions du R\u00e9el',      loc: 'Nyon · CH',        year: 1969, note: 'Auteur-leaning, creative documentary on Lake Geneva.' },
      { name: 'True/False',                loc: 'Missouri · USA',   year: 2004, note: 'Boutique Columbia, MO festival. Cult reputation for taste.' },
      { name: 'Full Frame',                loc: 'Durham, NC · USA', year: 1998, note: 'Curated, non-competitive. Carefully programmed canon-makers.' },
      { name: 'DOC NYC',                   loc: 'New York · USA',   year: 2010, note: 'Largest U.S. doc festival. Oscar-shortlist proving ground.' },
      { name: 'Doclisboa',                 loc: 'Lisbon · PT',      year: 2003, note: 'Politically engaged, archival-focused doc festival.' },
      { name: 'Sundance · Doc strand',     loc: 'Utah · USA',       year: 1985, note: 'Where the U.S. independent doc enters the global circuit.' },
    ],
    'student work': [
      { name: 'Cannes La Cin\u00e9f',      loc: 'France',           year: 1998, note: 'Cannes\u2019 official student-film competition. Top-tier launch.' },
      { name: 'Seh\u00fcchte',             loc: 'Potsdam · DE',     year: 1972, note: 'Europe\u2019s oldest student festival, at the Babelsberg academy.' },
      { name: 'Camerimage · Student \u00c9tudes', loc: 'Toru\u0144 · PL', year: 1993, note: 'Premier student-cinematography competition.' },
      { name: 'Munich Int\u2019l Film Schools',   loc: 'Germany',    year: 1981, note: 'HFF M\u00fcnchen\u2019s annual showcase of world film schools.' },
      { name: 'Student Academy Awards',    loc: 'Los Angeles · USA', year: 1972, note: 'The Oscars\u2019 student division. Career-launching.' },
      { name: 'NYU First Run',             loc: 'New York · USA',   year: 1981, note: 'Tisch School of the Arts\u2019 annual student showcase.' },
      { name: 'CILECT Prize',              loc: 'International',    year: 2011, note: 'Awarded by the global film-school association.' },
      { name: 'Beijing Student Film Fest', loc: 'China',            year: 1993, note: 'East-Asia\u2019s largest student film festival.' },
      { name: 'Festival Internacional Cine UNAM', loc: 'Mexico City · MX', year: 2011, note: 'Latin-American university festival.' },
      { name: 'Cinemed Student Section',   loc: 'Montpellier · FR', year: 1979, note: 'Mediterranean Film Festival\u2019s student programs.' },
    ],
    'horror & genre': [
      { name: 'Sitges',                    loc: 'Catalonia · ES',   year: 1968, note: 'The world\u2019s most prestigious fantastic-film festival.' },
      { name: 'Fantasia',                  loc: 'Montr\u00e9al · CA', year: 1996, note: 'North America\u2019s largest genre festival.' },
      { name: 'Fantastic Fest',            loc: 'Austin · USA',     year: 2005, note: 'Drafthouse-run; programmer-cult favourite.' },
      { name: 'BIFFF',                     loc: 'Brussels · BE',    year: 1983, note: 'Brussels Int\u2019l Fantastic Film Festival. The Golden Raven.' },
      { name: 'Beyond Fest',               loc: 'Los Angeles · USA', year: 2013, note: 'Egyptian/Aero theatre showcase of new genre cinema.' },
      { name: 'FrightFest',                loc: 'London · UK',      year: 2000, note: 'UK\u2019s annual horror flagship every August bank-holiday.' },
      { name: 'Screamfest',                loc: 'Los Angeles · USA', year: 2001, note: 'Oldest U.S. horror-film festival.' },
      { name: 'Imagine Film Festival',     loc: 'Amsterdam · NL',   year: 1985, note: 'Long-running Dutch fantastic + horror festival.' },
      { name: 'Night Visions',             loc: 'Helsinki · FI',    year: 2000, note: 'Finland\u2019s genre & cult-film festival.' },
      { name: 'Toronto After Dark',        loc: 'Canada',           year: 2006, note: '8 days of horror, sci-fi & action premieres.' },
    ],
    'animation': [
      { name: 'Annecy',                    loc: 'France',           year: 1960, note: 'The Cannes of animation. Cristal du long m\u00e9trage.' },
      { name: 'Ottawa Animation',          loc: 'Canada',           year: 1976, note: 'North America\u2019s leading animation festival.' },
      { name: 'Animafest Zagreb',          loc: 'Croatia',          year: 1972, note: 'Heritage of the Zagreb School of Animated Film.' },
      { name: 'Hiroshima Animation Season', loc: 'Japan',           year: 1985, note: 'ASIFA-Japan flagship. Successor to the Hiroshima Festival.' },
      { name: 'ITFS Stuttgart',            loc: 'Germany',          year: 1982, note: 'International Trickfilm Festival. Europe-wide reach.' },
      { name: 'Anima Mundi',               loc: 'Rio · S\u00e3o Paulo · BR', year: 1992, note: 'Latin America\u2019s largest animation festival.' },
      { name: 'Anima Brussels',            loc: 'Belgium',          year: 1982, note: 'Belgium\u2019s major international animation festival.' },
      { name: 'GLAS Animation',            loc: 'Berkeley · USA',   year: 2015, note: 'Curated, indie-leaning, art-animation festival.' },
      { name: 'Animation Block Party',     loc: 'Brooklyn · USA',   year: 2004, note: 'NYC\u2019s longest-running annual animation festival.' },
      { name: 'KROK',                      loc: 'Ukraine',          year: 1989, note: 'River-cruise animation festival; ASIFA-International event.' },
    ],
    'lgbtq+': [
      { name: 'Frameline',                 loc: 'San Francisco · USA', year: 1977, note: 'The world\u2019s oldest & largest LGBTQ+ film festival.' },
      { name: 'BFI Flare',                 loc: 'London · UK',      year: 1986, note: 'Formerly London Lesbian & Gay Film Festival.' },
      { name: 'Outfest',                   loc: 'Los Angeles · USA', year: 1982, note: 'Major Hollywood-adjacent LGBTQ+ showcase.' },
      { name: 'NewFest',                   loc: 'New York · USA',   year: 1988, note: 'NYC\u2019s LGBTQ+ film festival. SVA & IFC Center venues.' },
      { name: 'Inside Out',                loc: 'Toronto · CA',     year: 1991, note: 'Canada\u2019s largest LGBTQ+ film festival.' },
      { name: 'Mezipatra',                 loc: 'Prague · CZ',      year: 2000, note: 'Czech queer film festival, Mezipatra Prague & Brno.' },
      { name: 'Pink Apple',                loc: 'Z\u00fcrich · CH', year: 1997, note: 'Switzerland\u2019s national LGBTQ+ film festival.' },
      { name: 'Mardi Gras Film Festival',  loc: 'Sydney · AU',      year: 1993, note: 'Queer Screen\u2019s flagship, paired with Sydney Mardi Gras.' },
      { name: 'MIX Copenhagen',            loc: 'Denmark',          year: 1986, note: 'Scandinavia\u2019s oldest LGBTQ+ film festival.' },
      { name: 'Queer Lisboa',              loc: 'Portugal',         year: 1997, note: 'Iberia\u2019s leading queer film festival.' },
    ],
    'women-directed': [
      { name: 'Films de Femmes',           loc: 'Cr\u00e9teil · FR', year: 1979, note: 'Festival International de Films de Femmes. The oldest in the world.' },
      { name: 'Sguardi Altrove',           loc: 'Milan · IT',       year: 1994, note: 'Italy\u2019s flagship women\u2019s film festival.' },
      { name: 'Bentonville Film Festival', loc: 'Arkansas · USA',   year: 2015, note: 'Founded by Geena Davis to champion underrepresented voices.' },
      { name: 'Athena Film Festival',      loc: 'New York · USA',   year: 2011, note: 'Barnard\u2019s celebration of women & leadership in film.' },
      { name: 'UnderWire',                 loc: 'London · UK',      year: 2010, note: 'BAFTA-qualifying festival for female-identifying filmmakers.' },
      { name: 'Mumbai Women\u2019s Int\u2019l',  loc: 'India',       year: 2014, note: 'Showcasing women filmmakers from South & Southeast Asia.' },
      { name: 'IAWRT Asian Women\u2019s Film',  loc: 'New Delhi · IN', year: 2005, note: 'Asian women\u2019s documentary, fiction & rights cinema.' },
      { name: 'Brussels Int\u2019l Women\u2019s', loc: 'Belgium',    year: 2000, note: 'Femmes en r\u00e9sistance & global women\u2019s cinema.' },
      { name: 'Femme Frontera',            loc: 'El Paso · USA',    year: 2016, note: 'U.S./Mexico border showcase by women & non-binary filmmakers.' },
      { name: 'Women\u2019s Voices Now Festival', loc: 'Los Angeles · USA', year: 2010, note: 'Films from / about women facing systemic oppression.' },
    ],
    'experimental': [
      { name: 'IFFR · Rotterdam',          loc: 'Netherlands',      year: 1972, note: 'Founded by Huub Bals as anti-glamour & avant-garde.' },
      { name: 'Oberhausen',                loc: 'Germany',          year: 1954, note: 'Historic home of the artist-film & experimental short.' },
      { name: 'Images Festival',           loc: 'Toronto · CA',     year: 1988, note: 'Largest experimental moving-image festival in North America.' },
      { name: 'Crossroads',                loc: 'San Francisco · USA', year: 2009, note: 'San Francisco Cinematheque\u2019s avant-garde showcase.' },
      { name: 'EXiS',                      loc: 'Seoul · KR',       year: 2004, note: 'Experimental Film & Video Festival in Seoul.' },
      { name: 'Punto de Vista',            loc: 'Pamplona · ES',    year: 2005, note: 'Navarra International Documentary Film Festival, essayistic.' },
      { name: 'NYFF · Currents',           loc: 'New York · USA',   year: 1972, note: 'Formerly Views from the Avant-Garde, then Projections.' },
      { name: 'Onion City',                loc: 'Chicago · USA',    year: 1985, note: 'Chicago Filmmakers\u2019 annual experimental fest.' },
      { name: 'Festival du Nouveau Cin\u00e9ma', loc: 'Montr\u00e9al · CA', year: 1971, note: 'New & experimental cinema in Qu\u00e9bec.' },
      { name: 'Anti\u00ad-festival',       loc: 'Kuopio · FI',      year: 2002, note: 'Live art + experimental cinema in eastern Finland.' },
    ],
    'music': [
      { name: 'In-Edit',                   loc: 'Barcelona · ES',   year: 2003, note: 'International music documentary festival. Now in 6 cities.' },
      { name: 'Doc\u2019n Roll',            loc: 'London · UK',      year: 2014, note: 'UK\u2019s music-documentary festival.' },
      { name: 'Sound Unseen',              loc: 'Minneapolis · USA', year: 2000, note: 'Films-on-music festival across the Twin Cities.' },
      { name: 'CPH:DOX · Sound & Vision',  loc: 'Copenhagen · DK',  year: 2003, note: 'Music-doc strand at Europe\u2019s pioneer doc festival.' },
      { name: 'SXSW · 24 Beats Per Second', loc: 'Austin · USA',    year: 2007, note: 'SXSW\u2019s music-film strand. Where music docs break.' },
      { name: 'Berlin Music Video Awards', loc: 'Germany',          year: 2013, note: 'International independent music-video competition.' },
      { name: 'Sheffield DocFest · Music', loc: 'UK',               year: 1994, note: 'Long-standing music-doc strand within the main festival.' },
      { name: 'NewFilmmakers · Sound',     loc: 'New York · USA',   year: 1998, note: 'NYC music-film and music-video showcase.' },
      { name: 'Sound on Sight',            loc: 'Montr\u00e9al · CA', year: 2011, note: 'Music film festival programmed by industry critics.' },
      { name: 'Tampere Music Doc strand',  loc: 'Finland',          year: 1969, note: 'Music-documentary programming within Tampere\u2019s short festival.' },
    ],
    'environmental': [
      { name: 'Wildscreen',                loc: 'Bristol · UK',     year: 1982, note: 'The world\u2019s leading natural-history film festival.' },
      { name: 'DC Environmental',          loc: 'Washington · USA', year: 1993, note: 'Largest environmental film festival in the U.S.' },
      { name: 'Jackson Wild',              loc: 'Wyoming · USA',    year: 1991, note: 'Premier media awards for nature & conservation film.' },
      { name: 'FIFE',                      loc: 'Paris · FR',       year: 1983, note: 'Festival International du Film d\u2019Environnement.' },
      { name: 'CINE ECO',                  loc: 'Seia · PT',        year: 1995, note: 'Serra da Estrela environmental film festival.' },
      { name: 'EarthxFilm',                loc: 'Dallas · USA',     year: 2017, note: 'Environment & adventure films within EarthX expo.' },
      { name: 'Int\u2019l Wildlife Film Fest', loc: 'Montana · USA',  year: 1977, note: 'The world\u2019s first conservation film festival.' },
      { name: 'Banff Mountain Film Fest',  loc: 'Alberta · CA',     year: 1976, note: 'Mountain culture, environment & adventure cinema.' },
      { name: 'Planet in Focus',           loc: 'Toronto · CA',     year: 2000, note: 'Canada\u2019s leading green film festival.' },
      { name: 'Green Film Festival Seoul', loc: 'South Korea',      year: 2004, note: 'Asia\u2019s largest environmental film festival.' },
    ],
    'children & family': [
      { name: 'Cinekid',                   loc: 'Amsterdam · NL',   year: 1987, note: 'Europe\u2019s largest children & youth film festival.' },
      { name: 'Giffoni',                   loc: 'Salerno · IT',     year: 1971, note: 'World-famous children\u2019s festival; juries of kids.' },
      { name: 'Schlingel',                 loc: 'Chemnitz · DE',    year: 1996, note: 'German children\u2019s film festival; major industry meeting.' },
      { name: 'NY Int\u2019l Children\u2019s',   loc: 'New York · USA', year: 1997, note: 'NYICFF \u2014 the leading U.S. festival for kids.' },
      { name: 'Lucas',                     loc: 'Frankfurt · DE',   year: 1974, note: 'Germany\u2019s oldest international children\u2019s festival.' },
      { name: 'Buster',                    loc: 'Copenhagen · DK',  year: 1999, note: 'Children & youth film festival across Denmark.' },
      { name: 'Olympia Children\u2019s',   loc: 'Pyrgos · GR',       year: 1997, note: 'Greece\u2019s major children\u2019s & youth festival.' },
      { name: 'Chicago Int\u2019l Children\u2019s', loc: 'USA',     year: 1983, note: 'North America\u2019s oldest competitive children\u2019s fest.' },
      { name: 'Kristiansand Kids',         loc: 'Norway',           year: 1998, note: 'Norway\u2019s national children\u2019s film festival.' },
      { name: 'TIFF Next Wave',            loc: 'Toronto · CA',     year: 2012, note: 'TIFF\u2019s teen-programmed weekend festival.' },
    ],
    'underground': [
      { name: 'Slamdance',                 loc: 'Park City · USA',  year: 1995, note: 'Founded as an alt-Sundance for unrepresented filmmakers.' },
      { name: 'Chicago Underground',       loc: 'USA',              year: 1993, note: 'Genre-bending, anti-mainstream programming.' },
      { name: 'New York Underground',      loc: 'USA',              year: 1994, note: 'Defining 90s/00s NY underground festival (1994\u20132008).' },
      { name: 'Boston Underground',        loc: 'USA',              year: 1999, note: 'Cult / horror / weird-film festival at the Brattle Theatre.' },
      { name: 'Toronto Underground',       loc: 'Canada',           year: 2009, note: 'Independent showcase of unconventional cinema.' },
      { name: 'Cinepocalypse',             loc: 'Chicago · USA',    year: 2017, note: 'Music Box Theatre\u2019s genre-cinema festival.' },
      { name: 'Anthology · Essential Cinema', loc: 'New York · USA', year: 1970, note: 'Jonas Mekas\u2019 founding house for avant-garde cinema.' },
      { name: 'Mark Cousins\u2019 Locarno Open Doors', loc: 'CH',  year: 2003, note: 'Locarno strand for under-represented industries.' },
      { name: 'Cine-Excess',               loc: 'London · UK',      year: 2007, note: 'International festival of cult, exploitation & underground.' },
      { name: 'Mar del Plata · Las Venas', loc: 'Argentina',        year: 1954, note: 'South-American festival\u2019s cult and underground strand.' },
    ],
  };

  function normalize(name) {
    return (name || '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function injectStyles() {
    if (document.getElementById('cat-modal-styles')) return;
    const css = `
      .cat-row-clickable { cursor: pointer; }
      .cat-row-clickable::after {
        content: '\u2197';
        position: absolute; right: 0; top: 50%;
        transform: translate(0, -50%);
        font-family: var(--font-mono, monospace); font-size: 18px;
        color: var(--laural-yellow, #FAC703);
        opacity: 0; transition: opacity 240ms ease, transform 240ms ease;
        pointer-events: none;
      }
      .cat-row-clickable:hover::after {
        opacity: 1; transform: translate(-8px, -50%);
      }

      .cat-modal {
        position: fixed; inset: 0; z-index: 200;
        pointer-events: none;
      }
      .cat-modal.open { pointer-events: auto; }

      .cat-modal__backdrop {
        position: absolute; inset: 0;
        background: rgba(8, 6, 4, 0.55);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        opacity: 0; transition: opacity 360ms ease;
      }
      .cat-modal.open .cat-modal__backdrop { opacity: 1; }

      .cat-modal__panel {
        position: absolute; right: 0; top: 0; bottom: 0;
        width: min(640px, 92vw);
        background: #0d0d0d;
        color: #fafafa;
        font-family: var(--font-body, system-ui);
        transform: translateX(100%);
        transition: transform 520ms cubic-bezier(0.2, 0.85, 0.2, 1);
        display: flex; flex-direction: column;
        border-left: 1px solid rgba(255,255,255,0.08);
        box-shadow: -32px 0 64px rgba(0,0,0,0.45);
      }
      .cat-modal.open .cat-modal__panel { transform: translateX(0); }

      .cat-modal__head {
        padding: 32px 36px 22px;
        border-bottom: 1px solid rgba(255,255,255,0.08);
        display: flex; justify-content: space-between; align-items: flex-start;
        gap: 24px;
      }
      .cat-modal__head-text { flex: 1; min-width: 0; }

      .cat-modal__search-wrap {
        position: relative;
        padding: 14px 36px 14px;
        border-bottom: 1px solid rgba(255,255,255,0.08);
        display: flex; align-items: center; gap: 12px;
      }
      .cat-modal__search-icon {
        position: absolute; left: 44px; top: 50%;
        transform: translateY(-50%);
        font-size: 14px; color: rgba(250,250,250,0.35);
        pointer-events: none;
      }
      .cat-modal__search {
        flex: 1;
        appearance: none; border: 1px solid rgba(255,255,255,0.12);
        background: rgba(255,255,255,0.04);
        color: #fafafa;
        padding: 10px 12px 10px 32px;
        font-family: var(--font-body, system-ui);
        font-size: 13px; letter-spacing: 0.01em;
        border-radius: 4px;
        outline: none;
        transition: border-color 200ms ease, background 200ms ease;
      }
      .cat-modal__search:focus {
        border-color: var(--laural-yellow, #FAC703);
        background: rgba(255,255,255,0.06);
      }
      .cat-modal__search::placeholder { color: rgba(250,250,250,0.35); }
      .cat-modal__search-count {
        font-family: var(--font-mono, monospace); font-size: 10px;
        letter-spacing: 0.1em; color: rgba(250,250,250,0.45);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .cat-modal__eyebrow {
        font-family: var(--font-display, "Barlow Condensed");
        font-weight: 700; font-size: 11px;
        letter-spacing: 0.16em; text-transform: uppercase;
        color: var(--laural-yellow, #FAC703);
        margin-bottom: 14px;
        display: flex; align-items: center; gap: 10px;
      }
      .cat-modal__eyebrow::before {
        content: ''; display: inline-block;
        width: 7px; height: 7px; border-radius: 50%;
        background: var(--laural-yellow, #FAC703);
        box-shadow: 0 0 12px rgba(250,199,3,0.35);
      }
      .cat-modal__title {
        font-family: var(--font-display, "Barlow Condensed");
        font-weight: 900; text-transform: uppercase;
        font-size: clamp(40px, 5vw, 64px);
        line-height: 0.92; letter-spacing: -0.02em;
        color: #fafafa;
      }
      .cat-modal__sub {
        font-size: 13px; color: rgba(250,250,250,0.55);
        margin-top: 14px; line-height: 1.5;
        max-width: 42ch;
      }
      .cat-modal__close {
        appearance: none; border: 1px solid rgba(255,255,255,0.16);
        background: transparent; color: #fafafa;
        width: 36px; height: 36px; border-radius: 50%;
        font-size: 16px; line-height: 1; cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        transition: background 200ms ease, border-color 200ms ease, transform 200ms ease;
        flex-shrink: 0;
      }
      .cat-modal__close:hover {
        background: var(--laural-yellow, #FAC703);
        color: #0d0d0d; border-color: var(--laural-yellow, #FAC703);
        transform: rotate(90deg);
      }

      .cat-modal__list {
        flex: 1; overflow-y: auto;
        padding: 8px 0 40px;
        scrollbar-width: thin;
        scrollbar-color: rgba(255,255,255,0.18) transparent;
      }
      .cat-modal__list::-webkit-scrollbar { width: 6px; }
      .cat-modal__list::-webkit-scrollbar-thumb {
        background: rgba(255,255,255,0.18); border-radius: 3px;
      }

      .cat-row {
        display: grid;
        grid-template-columns: 56px 1fr auto;
        gap: 20px;
        padding: 22px 36px;
        border-bottom: 1px solid rgba(255,255,255,0.05);
        align-items: baseline;
        transition: background 200ms ease, padding 280ms cubic-bezier(0.2, 0.8, 0.2, 1);
      }
      .cat-row:hover {
        background: rgba(255,255,255,0.025);
        padding-left: 44px;
      }
      .cat-row .rank {
        font-family: var(--font-mono, monospace); font-size: 11px;
        letter-spacing: 0.1em; color: rgba(250,250,250,0.4);
        font-variant-numeric: tabular-nums;
      }
      .cat-row .name {
        font-family: var(--font-display, "Barlow Condensed");
        font-weight: 900; font-size: 26px;
        text-transform: uppercase; letter-spacing: -0.005em;
        line-height: 1.05; color: #fafafa;
        margin-bottom: 6px;
      }
      .cat-row .meta {
        font-size: 12px; color: rgba(250,250,250,0.55);
        line-height: 1.45;
      }
      .cat-row .meta b {
        color: #fafafa; font-weight: 600;
        margin-right: 8px;
        font-family: var(--font-display, "Barlow Condensed");
        letter-spacing: 0.04em; text-transform: uppercase;
        font-size: 11px;
      }
      .cat-row .year {
        font-family: var(--font-display, "Barlow Condensed");
        font-weight: 900; font-size: 22px;
        color: var(--laural-yellow, #FAC703);
        font-variant-numeric: tabular-nums;
        letter-spacing: 0.01em;
      }

      .cat-modal__foot {
        padding: 16px 36px;
        border-top: 1px solid rgba(255,255,255,0.08);
        font-family: var(--font-display, "Barlow Condensed");
        font-weight: 700; font-size: 10px;
        letter-spacing: 0.16em; text-transform: uppercase;
        color: rgba(250,250,250,0.35);
        display: flex; justify-content: space-between;
      }

      body.cat-modal-open { overflow: hidden; }

      @media (max-width: 640px) {
        .cat-modal__head { padding: 24px 22px 18px; }
        .cat-row { grid-template-columns: 40px 1fr auto; gap: 14px; padding: 18px 22px; }
        .cat-row:hover { padding-left: 28px; }
        .cat-modal__foot { padding: 14px 22px; }
      }

      body.reduce-motion .cat-modal__panel { transition-duration: 0.01ms; }
      body.reduce-motion .cat-modal__backdrop { transition-duration: 0.01ms; }
    `;
    const s = document.createElement('style');
    s.id = 'cat-modal-styles';
    s.textContent = css;
    document.head.appendChild(s);
  }

  function buildModal() {
    let modal = document.getElementById('cat-modal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'cat-modal';
    modal.className = 'cat-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = `
      <div class="cat-modal__backdrop" data-close="1"></div>
      <aside class="cat-modal__panel" aria-labelledby="cat-modal-title">
        <header class="cat-modal__head">
          <div class="cat-modal__head-text">
            <div class="cat-modal__eyebrow" id="cat-modal-eyebrow">// 10 ESSENTIAL FESTIVALS</div>
            <h2 class="cat-modal__title" id="cat-modal-title">Short films</h2>
            <p class="cat-modal__sub" id="cat-modal-sub"></p>
          </div>
          <button type="button" class="cat-modal__close" aria-label="Close" data-close="1">\u2715</button>
        </header>
        <div class="cat-modal__search-wrap">
          <input type="text" id="cat-modal-search" class="cat-modal__search"
                 placeholder="Search festivals…" aria-label="Filter festivals" />
          <span class="cat-modal__search-icon" aria-hidden="true">\u29CA</span>
          <span class="cat-modal__search-count" id="cat-modal-count"></span>
        </div>
        <div class="cat-modal__list" id="cat-modal-list"></div>
        <footer class="cat-modal__foot">
          <span>CURATED \u00b7 FESTIVAL CIRCUIT</span>
          <span>ESC TO CLOSE</span>
        </footer>
      </aside>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', (e) => {
      if (e.target.closest('[data-close="1"]')) close();
    });

    const searchEl = modal.querySelector('#cat-modal-search');
    if (searchEl) {
      searchEl.addEventListener('input', () => filter(searchEl.value));
    }
    return modal;
  }

  // Hold the list currently rendered in the modal so the search can
  // re-render with a filter applied.
  let _currentList = null;

  function renderList(list) {
    const host = document.getElementById('cat-modal-list');
    const countEl = document.getElementById('cat-modal-count');
    host.innerHTML = list.map((f, i) => `
      <div class="cat-row">
        <span class="rank">${String(i + 1).padStart(2, '0')}</span>
        <div>
          <div class="name">${f.name}</div>
          <div class="meta"><b>${f.loc}</b>${f.note}</div>
        </div>
        <span class="year">${f.year}</span>
      </div>
    `).join('');
    if (countEl) countEl.textContent = `${list.length} / ${(_currentList || list).length}`;
  }

  function filter(query) {
    if (!_currentList) return;
    const q = (query || '').trim().toLowerCase();
    const filtered = !q ? _currentList
      : _currentList.filter(f =>
          (f.name + ' ' + f.loc + ' ' + f.note).toLowerCase().includes(q));
    renderList(filtered);
  }

  function open(topic, sub) {
    injectStyles();
    const modal = buildModal();
    const list = PICKS[normalize(topic)];
    if (!list) return;

    document.getElementById('cat-modal-title').textContent = topic;
    document.getElementById('cat-modal-sub').textContent = sub || '';
    document.getElementById('cat-modal-eyebrow').textContent =
      '// 10 ESSENTIAL FESTIVALS \u00b7 ' + topic.toUpperCase();

    _currentList = list;
    const searchEl = modal.querySelector('#cat-modal-search');
    if (searchEl) searchEl.value = '';
    renderList(list);

    const host = document.getElementById('cat-modal-list');
    host.scrollTop = 0;

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('cat-modal-open');
  }

  function close() {
    const modal = document.getElementById('cat-modal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('cat-modal-open');
  }

  function wireRows() {
    const rows = document.querySelectorAll('#scene-topics .topics-row');
    rows.forEach((row) => {
      const topicEl = row.querySelector('.topic');
      const subEl = row.querySelector('.sub');
      if (!topicEl) return;
      const topic = topicEl.textContent.trim();
      if (!PICKS[normalize(topic)]) return; // skip if we have no list
      row.classList.add('cat-row-clickable');
      row.setAttribute('role', 'button');
      row.setAttribute('tabindex', '0');
      row.setAttribute('aria-label', 'Show 10 essential festivals: ' + topic);
      const handler = (e) => {
        if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
        if (e.type === 'keydown') e.preventDefault();
        open(topic, subEl ? subEl.textContent.trim() : '');
      };
      row.addEventListener('click', handler);
      row.addEventListener('keydown', handler);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireRows);
  } else {
    wireRows();
  }
})();
