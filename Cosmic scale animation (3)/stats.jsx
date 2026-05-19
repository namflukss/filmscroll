/* ============================================================
   stats.jsx — React + Framer Motion island for the stat cards.
   Mounted into #stats-react-root once framer-motion is ready.
   ============================================================ */

(function () {
  function mount() {
    const FM = window.FramerMotion;
    if (!FM) return;
    const { motion, useInView, animate } = FM;
    const { useRef, useState, useEffect } = React;

    const STAT_CARDS = [
      { idx: '01', num: 10000, suffix: '+', lbl: 'Active festivals worldwide, 2024 est.', src: 'Stephen Follows / FilmFreeway' },
      { idx: '02', num: 9396,  suffix: '',  lbl: 'Films screened at Cannes-week markets', src: 'Marché du Film, 2024' },
      { idx: '03', num: 78,    suffix: 'yr', lbl: 'Years since Cannes\u2019 first edition', src: 'Festival de Cannes, est. 1946' },
      { idx: '04', num: 2400,  suffix: '+', lbl: 'Submissions to Sundance each cycle', src: 'Sundance Institute' },
    ];

    function Counter({ to, suffix }) {
      const ref = useRef(null);
      const inView = useInView(ref, { once: true, margin: '-10% 0px' });
      const [val, setVal] = useState(0);
      useEffect(() => {
        if (!inView) return;
        const controls = animate(0, to, {
          duration: 1.8, ease: [0.2, 0.8, 0.2, 1],
          onUpdate: (v) => setVal(v),
        });
        return () => controls.stop();
      }, [inView, to]);
      return (
        <span ref={ref}>
          {Math.round(val).toLocaleString()}
          {suffix && <span className="unit">{suffix}</span>}
        </span>
      );
    }

    function StatCard({ card, i }) {
      const ref = useRef(null);
      const inView = useInView(ref, { once: true, margin: '-10% 0px' });
      return (
        <motion.div
          ref={ref}
          className="stat-card"
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.9, delay: i * 0.08, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <motion.span
            className="idx"
            initial={{ opacity: 0 }}
            animate={inView ? { opacity: 1 } : {}}
            transition={{ delay: 0.4 + i * 0.08, duration: 0.6 }}
          >
            {card.idx}
          </motion.span>
          <div className="num">
            <Counter to={card.num} suffix={card.suffix} />
          </div>
          <div>
            <div className="lbl">{card.lbl}</div>
            <div className="src">{card.src}</div>
          </div>
        </motion.div>
      );
    }

    function Stats() {
      return (
        <div className="stats-grid">
          {STAT_CARDS.map((c, i) => <StatCard key={c.idx} card={c} i={i} />)}
        </div>
      );
    }

    const root = ReactDOM.createRoot(document.getElementById('stats-react-root'));
    root.render(<Stats />);
  }

  if (window.FramerMotion) {
    mount();
  } else {
    window.addEventListener('framer-motion-ready', mount, { once: true });
  }
})();
