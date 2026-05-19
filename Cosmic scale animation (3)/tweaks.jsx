/* ============================================================
   tweaks.jsx — Tweaks panel for the Festival Universe essay.
   Exposes palette / gradient / accent / typography / chrome /
   pacing controls and applies them live via class + CSS var.
   ============================================================ */

(function () {
  function hexToRgb(h) {
    if (!h || typeof h !== 'string') return null;
    const s = h.replace('#', '');
    if (s.length !== 3 && s.length !== 6) return null;
    const exp = s.length === 3 ? s.split('').map(c => c + c).join('') : s;
    const m = exp.match(/.{2}/g);
    return { r: parseInt(m[0], 16), g: parseInt(m[1], 16), b: parseInt(m[2], 16) };
  }

  const DISPLAY_FONTS = [
    'Barlow Condensed',
    'Bebas Neue',
    'Anton',
    'Oswald',
    'Archivo Black',
  ];
  const BODY_FONTS = [
    'Inter',
    'DM Sans',
    'Space Grotesk',
    'Helvetica Neue',
  ];

  const GRADIENTS = [
    ['#FF5200', '#C81400'],  // Laural brand
    ['#5B5BD6', '#1F1F8B'],  // indigo
    ['#E0457B', '#7C1A3A'],  // magenta
    ['#3A8C5F', '#0F3A23'],  // forest
    ['#2D6FB8', '#0E2A4A'],  // cobalt
    ['#5F5F66', '#1A1A1F'],  // slate
  ];

  // File picker that reads an image as a data URL and hands it back.
  // Used for the per-film card background.
  function TweakImage({ label, value, onChange }) {
    const inputRef = React.useRef(null);
    function onFile(e) {
      const file = e.target.files && e.target.files[0];
      e.target.value = ''; // allow re-picking the same file later
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => onChange(reader.result);
      reader.readAsDataURL(file);
    }
    return (
      <TweakRow label={label}>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {value ? (
            <span
              aria-hidden="true"
              style={{
                width: 28, height: 18, borderRadius: 3,
                backgroundImage: `url(${value})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                border: '1px solid rgba(255,255,255,0.18)',
                flexShrink: 0,
              }}
            />
          ) : null}
          <button
            type="button"
            className="twk-btn"
            onClick={() => inputRef.current && inputRef.current.click()}
            style={{ padding: '4px 10px', fontSize: 11 }}
          >
            {value ? 'Replace' : 'Choose…'}
          </button>
          {value ? (
            <button
              type="button"
              className="twk-btn secondary"
              onClick={() => onChange('')}
              style={{ padding: '4px 10px', fontSize: 11 }}
            >
              Clear
            </button>
          ) : null}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={onFile}
            style={{ display: 'none' }}
          />
        </div>
      </TweakRow>
    );
  }

  function TweaksApp() {
    const { useEffect, useState } = React;
    const [t, setTweak] = useTweaks(window.TWEAK_DEFAULTS);
    const [festivalIdx, setFestivalIdx] = useState(0);
    const [filmIdx, setFilmIdx] = useState(0);

    const festivals = Array.isArray(t.festivals) ? t.festivals : [];
    const films = Array.isArray(t.films) ? t.films : [];
    const calendar = Array.isArray(t.calendar) ? t.calendar : [];
    const fIdx = Math.min(festivalIdx, Math.max(festivals.length - 1, 0));
    const mIdx = Math.min(filmIdx, Math.max(films.length - 1, 0));
    const [calIdx, setCalIdx] = useState(0);
    const cIdx = Math.min(calIdx, Math.max(calendar.length - 1, 0));
    const currentFest = festivals[fIdx] || {};
    const currentFilm = films[mIdx] || {};
    const currentCal  = calendar[cIdx] || {};

    function pad2(n) { return String(n + 1).padStart(2, '0'); }

    // Update one festival entry. Persists the whole array via setTweak,
    // dispatches a festival:update event so the WebGL globe can reposition
    // its sprite, and rewrites the matching .row in the right-side HTML list.
    function updateFestival(partial) {
      const next = festivals.map((f, i) => i === fIdx ? { ...f, ...partial } : f);
      setTweak('festivals', next);
      window.dispatchEvent(new CustomEvent('festival:update', { detail: { idx: fIdx, partial } }));
      const row = document.querySelector(`#globe-list .row[data-idx="${fIdx}"]`);
      if (row) {
        const merged = { ...festivals[fIdx], ...partial };
        const yr = row.querySelector('.yr'); if (yr) yr.textContent = merged.year;
        const nm = row.querySelector('.name'); if (nm) nm.textContent = merged.name;
        const ct = row.querySelector('.ct'); if (ct) ct.textContent = merged.country;
      }
      // keep window.FESTIVALS in sync for anything else that reads it
      if (window.FESTIVALS && window.FESTIVALS[fIdx]) {
        Object.assign(window.FESTIVALS[fIdx], partial);
      }
    }

    // Update one film entry. The films scene re-bakes its card texture in
    // response to the event and re-emits films:activeChange when it's the
    // currently-visible film so the bt-* hero overlay refreshes too.
    function updateFilm(partial) {
      const next = films.map((f, i) => i === mIdx ? { ...f, ...partial } : f);
      setTweak('films', next);
      window.dispatchEvent(new CustomEvent('film:update', { detail: { idx: mIdx, partial } }));
      if (window.FILMS && window.FILMS[mIdx]) {
        Object.assign(window.FILMS[mIdx], partial);
      }
    }

    // Update / add / delete calendar festivals. Each call re-renders the
    // ring from scratch (the calendar scene listens for calendar:update).
    const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    function autoDate(month, day) {
      return (MONTHS[(month | 0) - 1] || '?') + ' ' + (day | 0);
    }
    function commitCalendar(next, focusIdx) {
      setTweak('calendar', next);
      window.CALENDAR = next.map(f => ({ ...f }));
      window.dispatchEvent(new CustomEvent('calendar:update', { detail: { calendar: next } }));
      if (typeof focusIdx === 'number') {
        // small delay so render lands before focus
        setTimeout(() => window.dispatchEvent(
          new CustomEvent('calendar:focus', { detail: { idx: focusIdx } })
        ), 0);
      }
    }
    function updateCalendar(partial) {
      const next = calendar.map((f, i) => {
        if (i !== cIdx) return f;
        const merged = { ...f, ...partial };
        // auto-refresh the display date when month/day changes
        if ('month' in partial || 'day' in partial) {
          merged.date = autoDate(merged.month, merged.day);
        }
        return merged;
      });
      commitCalendar(next, cIdx);
    }
    function addCalendar() {
      const next = [...calendar, {
        name: 'New Festival', loc: 'Location', month: 6, day: 15, date: 'Jun 15',
      }];
      commitCalendar(next, next.length - 1);
      setCalIdx(next.length - 1);
    }
    function removeCalendar() {
      if (calendar.length <= 1) return;
      const next = calendar.filter((_, i) => i !== cIdx);
      const nextIdx = Math.min(cIdx, next.length - 1);
      commitCalendar(next, nextIdx);
      setCalIdx(nextIdx);
    }

    /* palette via body class */
    useEffect(() => {
      const cls = document.body.classList;
      ['palette-brand', 'palette-cinema', 'palette-mono'].forEach(c => cls.remove(c));
      cls.add('palette-' + (t.palette || 'brand'));
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    }, [t.palette]);

    /* brand gradient — overrides --laural-orange + --laural-red */
    useEffect(() => {
      const r = document.documentElement.style;
      if (Array.isArray(t.gradient) && t.gradient.length >= 2) {
        r.setProperty('--laural-orange', t.gradient[0]);
        r.setProperty('--laural-red', t.gradient[1]);
      }
    }, [t.gradient]);

    /* accent — overrides yellow tokens */
    useEffect(() => {
      const r = document.documentElement.style;
      r.setProperty('--laural-yellow', t.accent);
      const rgb = hexToRgb(t.accent);
      if (rgb) {
        r.setProperty('--laural-yellow-30', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.30)`);
        r.setProperty('--laural-yellow-10', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.10)`);
        r.setProperty('--laural-yellow-soft', t.accent);
      }
    }, [t.accent]);

    /* display font — overrides --font-display */
    useEffect(() => {
      const r = document.documentElement.style;
      r.setProperty('--font-display', `"${t.displayFont}", "Arial Narrow", "Barlow Condensed", sans-serif`);
    }, [t.displayFont]);

    /* body font — overrides --font-body + --font-headline */
    useEffect(() => {
      const r = document.documentElement.style;
      r.setProperty('--font-body', `"${t.bodyFont}", system-ui, sans-serif`);
      r.setProperty('--font-headline', `"${t.bodyFont}", "Asap", "Inter", sans-serif`);
    }, [t.bodyFont]);

    /* display scale */
    useEffect(() => {
      document.documentElement.style.setProperty('--display-scale', String(t.displayScale));
    }, [t.displayScale]);

    /* marquee shadow word */
    useEffect(() => {
      const el = document.querySelector('.display-shadow');
      if (el) el.textContent = t.marquee || '';
    }, [t.marquee]);

    /* HUD visibility */
    useEffect(() => {
      document.body.classList.toggle('hud-hidden', !t.hud);
    }, [t.hud]);

    /* globe wireframe */
    useEffect(() => {
      window.dispatchEvent(new CustomEvent('globe:setWireframe', { detail: !!t.wireframe }));
    }, [t.wireframe]);

    /* grain overlay */
    useEffect(() => {
      document.body.classList.toggle('with-grain', !!t.grain);
    }, [t.grain]);

    /* reduce motion */
    useEffect(() => {
      document.body.classList.toggle('reduce-motion', !!t.reduceMotion);
    }, [t.reduceMotion]);

    /* scene depth */
    useEffect(() => {
      document.documentElement.style.setProperty('--scroll-depth', t.depth);
      if (window.ScrollTrigger) {
        requestAnimationFrame(() => window.ScrollTrigger.refresh());
      }
    }, [t.depth]);

    /* film-card global style — image opacity + text color override */
    useEffect(() => {
      // Map symbolic text-color tweak → actual hex (or null for auto).
      const TEXT_MAP = { light: '#FFFFFF', dark: '#0D0D0D' };
      window.FILM_CARD_STYLE = {
        imageOpacity: t.cardImageOpacity,
        textColor: TEXT_MAP[t.cardTextColor] || null,
      };
      window.dispatchEvent(new CustomEvent('films:styleChange'));
    }, [t.cardImageOpacity, t.cardTextColor]);

    /* Box visibility — hide/show information panels across the page */
    useEffect(() => {
      const cls = document.body.classList;
      cls.toggle('hide-globe-list',       !t.showGlobeList);
      cls.toggle('hide-globe-cap',        !t.showGlobeCap);
      cls.toggle('hide-timeline-readout', !t.showTimelineReadout);
      cls.toggle('hide-genesis-meta',     !t.showGenesisMeta);
      cls.toggle('hide-open-corners',     !t.showOpenCorners);
      if (window.ScrollTrigger) {
        requestAnimationFrame(() => window.ScrollTrigger.refresh());
      }
    }, [t.showGlobeList, t.showGlobeCap, t.showTimelineReadout, t.showGenesisMeta, t.showOpenCorners]);

    /* Scene-cut transitions */
    useEffect(() => {
      document.body.classList.toggle('cut-transitions', !!t.cutTransitions);
    }, [t.cutTransitions]);

    /* Custom cursor */
    useEffect(() => {
      document.body.classList.toggle('no-cursor', !t.customCursor);
    }, [t.customCursor]);

    /* Smooth scroll (Lenis) */
    useEffect(() => {
      if (!window.lenis) return;
      if (t.smoothScroll) window.lenis.start(); else window.lenis.stop();
    }, [t.smoothScroll]);

    /* Neon Noir mode */
    useEffect(() => {
      document.body.classList.toggle('noir', !!t.noir);
      if (window.ScrollTrigger) {
        requestAnimationFrame(() => window.ScrollTrigger.refresh());
      }
    }, [t.noir]);

    return (
      <TweaksPanel title="Tweaks">
        <TweakSection label="Palette" />
        <TweakRadio
          label="Ground"
          value={t.palette}
          options={['brand', 'cinema', 'mono']}
          onChange={v => setTweak('palette', v)}
        />
        <TweakColor
          label="Gradient"
          value={t.gradient}
          options={GRADIENTS}
          onChange={v => setTweak('gradient', v)}
        />
        <TweakColor
          label="Accent"
          value={t.accent}
          options={['#FAC703', '#FFFFFF', '#FF5200', '#33D9B2', '#FF4FB5', '#5B5BD6']}
          onChange={v => setTweak('accent', v)}
        />

        <TweakSection label="Type" />
        <TweakSelect
          label="Display font"
          value={t.displayFont}
          options={DISPLAY_FONTS}
          onChange={v => setTweak('displayFont', v)}
        />
        <TweakSelect
          label="Body font"
          value={t.bodyFont}
          options={BODY_FONTS}
          onChange={v => setTweak('bodyFont', v)}
        />
        <TweakSlider
          label="Display scale"
          value={t.displayScale}
          min={0.7} max={1.4} step={0.05} unit="×"
          onChange={v => setTweak('displayScale', v)}
        />
        <TweakText
          label="Marquee word"
          value={t.marquee}
          onChange={v => setTweak('marquee', (v || '').toUpperCase().slice(0, 14))}
        />

        <TweakSection label="Chrome" />
        <TweakToggle
          label="HUD"
          value={!!t.hud}
          onChange={v => setTweak('hud', v)}
        />
        <TweakToggle
          label="Globe wireframe"
          value={!!t.wireframe}
          onChange={v => setTweak('wireframe', v)}
        />
        <TweakToggle
          label="Grain overlay"
          value={!!t.grain}
          onChange={v => setTweak('grain', v)}
        />
        <TweakToggle
          label="Custom cursor"
          value={!!t.customCursor}
          onChange={v => setTweak('customCursor', v)}
        />
        <TweakToggle
          label="Cut transitions"
          value={!!t.cutTransitions}
          onChange={v => setTweak('cutTransitions', v)}
        />
        <TweakToggle
          label="Smooth scroll"
          value={!!t.smoothScroll}
          onChange={v => setTweak('smoothScroll', v)}
        />
        <TweakToggle
          label="Neon Noir mode"
          value={!!t.noir}
          onChange={v => setTweak('noir', v)}
        />
        <TweakButton
          label="🎲 Random festival"
          onClick={() => window.dispatchEvent(new CustomEvent('festival:random'))}
        />

        <TweakSection label="Boxes" />
        <TweakToggle
          label="Globe list"
          value={!!t.showGlobeList}
          onChange={v => setTweak('showGlobeList', v)}
        />
        <TweakToggle
          label="Globe caption"
          value={!!t.showGlobeCap}
          onChange={v => setTweak('showGlobeCap', v)}
        />
        <TweakToggle
          label="Timeline readout"
          value={!!t.showTimelineReadout}
          onChange={v => setTweak('showTimelineReadout', v)}
        />
        <TweakToggle
          label="Genesis meta"
          value={!!t.showGenesisMeta}
          onChange={v => setTweak('showGenesisMeta', v)}
        />
        <TweakToggle
          label="Open corners"
          value={!!t.showOpenCorners}
          onChange={v => setTweak('showOpenCorners', v)}
        />

        <TweakSection label="Festivals" />
        <TweakSelect
          label="Edit pin"
          value={String(fIdx)}
          options={festivals.map((f, i) => ({ value: String(i), label: `${pad2(i)} \u2014 ${f.name}` }))}
          onChange={v => setFestivalIdx(parseInt(v, 10))}
        />
        <TweakText
          label="Name"
          value={currentFest.name || ''}
          onChange={v => updateFestival({ name: v })}
        />
        <TweakText
          label="Country"
          value={currentFest.country || ''}
          onChange={v => updateFestival({ country: (v || '').toUpperCase().slice(0, 3) })}
        />
        <TweakNumber
          label="Year"
          value={currentFest.year ?? 1932}
          min={1900} max={2100} step={1}
          onChange={v => updateFestival({ year: v })}
        />
        <TweakNumber
          label="Latitude"
          value={currentFest.lat ?? 0}
          min={-90} max={90} step={0.1} unit="\u00b0"
          onChange={v => updateFestival({ lat: v })}
        />
        <TweakNumber
          label="Longitude"
          value={currentFest.lng ?? 0}
          min={-180} max={180} step={0.1} unit="\u00b0"
          onChange={v => updateFestival({ lng: v })}
        />

        <TweakSection label="Films" />
        <TweakSelect
          label="Edit card"
          value={String(mIdx)}
          options={films.map((f, i) => ({ value: String(i), label: `${pad2(i)} \u2014 ${f.title}` }))}
          onChange={v => setFilmIdx(parseInt(v, 10))}
        />
        <TweakText
          label="Title"
          value={currentFilm.title || ''}
          onChange={v => updateFilm({ title: v })}
        />
        <TweakNumber
          label="Year"
          value={currentFilm.year ?? 2000}
          min={1900} max={2100} step={1}
          onChange={v => updateFilm({ year: v })}
        />
        <TweakText
          label="Festival"
          value={currentFilm.fest || ''}
          onChange={v => updateFilm({ fest: v })}
        />
        <TweakText
          label="Award"
          value={currentFilm.award || ''}
          onChange={v => updateFilm({ award: v })}
        />
        <TweakText
          label="Director"
          value={currentFilm.director || ''}
          onChange={v => updateFilm({ director: v })}
        />
        <TweakImage
          label="Card image"
          value={currentFilm.image || ''}
          onChange={v => updateFilm({ image: v })}
        />
        <TweakSlider
          label="Image opacity"
          value={t.cardImageOpacity}
          min={0} max={1} step={0.05} unit=""
          onChange={v => setTweak('cardImageOpacity', v)}
        />
        <TweakRadio
          label="Text color"
          value={t.cardTextColor}
          options={['auto', 'light', 'dark']}
          onChange={v => setTweak('cardTextColor', v)}
        />

        <TweakSection label="Calendar" />
        <TweakSelect
          label="Edit pin"
          value={String(cIdx)}
          options={calendar.map((f, i) => ({
            value: String(i),
            label: `${pad2(i)} \u2014 ${f.name} (${f.date || (autoDate(f.month, f.day))})`,
          }))}
          onChange={v => {
            const next = parseInt(v, 10);
            setCalIdx(next);
            window.dispatchEvent(new CustomEvent('calendar:focus', { detail: { idx: next } }));
          }}
        />
        <TweakText
          label="Name"
          value={currentCal.name || ''}
          onChange={v => updateCalendar({ name: v })}
        />
        <TweakText
          label="Location"
          value={currentCal.loc || ''}
          onChange={v => updateCalendar({ loc: v })}
        />
        <TweakNumber
          label="Month"
          value={currentCal.month ?? 1}
          min={1} max={12} step={1}
          onChange={v => updateCalendar({ month: v })}
        />
        <TweakNumber
          label="Day"
          value={currentCal.day ?? 1}
          min={1} max={31} step={1}
          onChange={v => updateCalendar({ day: v })}
        />
        <TweakText
          label="Event dates"
          value={currentCal.eventDate || ''}
          onChange={v => updateCalendar({ eventDate: v })}
        />
        <TweakText
          label="Submission deadline"
          value={currentCal.deadline || ''}
          onChange={v => updateCalendar({ deadline: v })}
        />
        <div style={{ display: 'flex', gap: 6 }}>
          <TweakButton label="+ Add festival" onClick={addCalendar} />
          <TweakButton label="Delete" secondary onClick={removeCalendar} />
        </div>

        <TweakSection label="Pacing" />
        <TweakSlider
          label="Scene depth"
          value={t.depth}
          min={0.5} max={2.5} step={0.1} unit="×"
          onChange={v => setTweak('depth', v)}
        />
        <TweakToggle
          label="Reduce motion"
          value={!!t.reduceMotion}
          onChange={v => setTweak('reduceMotion', v)}
        />
      </TweaksPanel>
    );
  }

  function mount() {
    if (!window.React || !window.ReactDOM || !window.TweaksPanel) return false;
    const host = document.getElementById('tweaks-root');
    if (!host) return false;
    if (host.dataset.mounted === '1') return true;
    host.dataset.mounted = '1';
    ReactDOM.createRoot(host).render(<TweaksApp />);
    return true;
  }

  if (!mount()) {
    window.addEventListener('framer-motion-ready', () => {
      const tryMount = (n = 0) => {
        if (mount() || n > 20) return;
        setTimeout(() => tryMount(n + 1), 50);
      };
      tryMount();
    }, { once: true });
  }
})();
