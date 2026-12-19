/* random.js - shuffle with "seen this session" memory (sessionStorage, fails safe).
   const r = P.random.create(data);  r.pick('Development'); r.seen(); r.quiz(post) */
(() => {
  const P = (window.Plainly = window.Plainly || {});
  const KEY = "plainly.seen";

  const load = () => {
    try {
      return JSON.parse(sessionStorage.getItem(KEY)) || [];
    } catch {
      return [];
    }
  };
  const save = (v) => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(v));
    } catch {
      /* private mode: keep in memory only */
    }
  };
  const sample = (a) => a[Math.floor(Math.random() * a.length)];

  P.random = {
    create(data) {
      let seen = load().filter((s) => data.visible.some((p) => p.slug === s));
      let current = null;

      return {
        get current() {
          return current;
        },

        // topic: 'Any topic' | 'Development' | 'Technology' | 'Design'
        pick(topic = "Any topic") {
          const pool = data.visible.filter(
            (p) => topic === "Any topic" || p.category === topic,
          );
          if (!pool.length) return null;
          let fresh = pool.filter((p) => !seen.includes(p.slug));
          if (!fresh.length) {
            // everything in this topic has been seen: start the topic over
            seen = seen.filter((s) => !pool.some((p) => p.slug === s));
            fresh = pool.filter((p) => p.slug !== current?.slug);
            if (!fresh.length) fresh = pool;
          }
          current = sample(fresh);
          seen = [...seen.filter((s) => s !== current.slug), current.slug];
          save(seen);
          return current;
        },

        // Earlier picks, most recent first, excluding the one on screen.
        seen(limit = 6) {
          return seen
            .filter((s) => s !== current?.slug)
            .reverse()
            .slice(0, limit)
            .map((s) => data.bySlug[s])
            .filter(Boolean);
        },

        quiz: (post) =>
          post && post.quick_check.length ? sample(post.quick_check) : null,

        // Show a note that was picked earlier (the "seen this session" thumbnails).
        show(slug) {
          current = data.bySlug[slug] || current;
          return current;
        },
      };
    },
  };
})();
