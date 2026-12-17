// The Yunnan + Harbin trip, day by day, read from the trip site's days.json. Arrows step through the days, the round arrow goes back to today, and the views show the plan, places, tips or all of it.
const SITE = "https://mohammedalsahli7.github.io/Travel-agnet/", DATA = SITE + "days.json";
const M = Modifier, P = ColorProvider, { Normal, Medium, SemiBold, Bold } = FontWeight, mid = Alignment.CenterVertically;
const K = {
  ground: P("#F8F2E8", "#18261D"), ink: P("#213A2B", "#F1EADF"), soft: P("#4A5A50", "#B9C4BB"), ter: P("#9A4A24", "#E9A47D"),
  badge: P("#254030", "#E9C9A8"), onBadge: P("#F8F2E8", "#18261D"), sand: P("#E9C9A8", "#6B3E1F"), line: P("#D8CFBD", "#2E4236"),
  band: P("#254030", "#E9C9A8"), chip: P("#E6D8BF", "#2E4A39"), dot: P("#9A4A24", "#E9A47D"),
};
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const https = u => typeof u === "string" && /^https:\/\/(uri\.amap\.com|www\.google\.com)\//.test(u) ? u : null;
const VIEWS = ["plan", "places", "tips", "all"], NAMES = { plan: "Plan", places: "Places", tips: "Tips", all: "All" };
const TYPES = { sight: "Sight", coffee: "Coffee", shop: "Shop", halal: "Halal food", move: "Transport" };

// Which trip day is today, by the phone's own date and time zone: today, else day 1 before the trip, else the last day.
const pick = (days, ctx) => {
  const today = dayOf(ctx.now, ctx.timeZone), i = days.findIndex(d => dayOf(d.date, ctx.timeZone) === today);
  if (i >= 0) return { i, mode: "on", wait: 0 };
  const first = dayOf(days[0].date, ctx.timeZone);
  return today < first ? { i: 0, mode: "before", wait: first - today } : { i: days.length - 1, mode: "after", wait: 0 };
};
// The day on show: today moved by the arrows, kept inside the trip.
const shown = (days, ctx) => { const t = pick(days, ctx), i = Math.max(0, Math.min(days.length - 1, t.i + (ctx.state.off || 0))); return { ...t, ti: t.i, i, moved: i !== t.i }; };

widget = {
  initialState: { days: [], view: "plan", off: 0 }, refreshMinutes: 720,
  async load(ctx) {
    const r = await fetch(DATA);
    if (!r.ok) throw new Error("status " + r.status);
    const j = await r.json();
    if (!Array.isArray(j.days) || !j.days.length) throw new Error("no days");
    ctx.state.days = j.days.slice(0, 40).map(d => ({
      n: d.n, date: String(d.date), title: String(d.title), warn: d.warn ? String(d.warn) : null,
      stay: d.stay ? { en: String(d.stay.en), zh: String(d.stay.zh || ""), url: https(d.stay.url) } : null,
      steps: (d.steps || []).slice(0, 12).map(s => ({ time: String(s.time), text: String(s.text) })),
      places: (d.places || []).slice(0, 12).map(p => ({ type: String(p.type), en: String(p.en), zh: String(p.zh || ""), url: https(p.url) })),
      tips: (d.tips || []).slice(0, 8).map(String),
    }));
  },
  actions: {
    async refresh(ctx) { await widget.load(ctx); },
    view(ctx, a) { if (VIEWS.includes(a?.v)) ctx.state.view = a.v; },
    shift(ctx, a) {
      const days = ctx.state.days; if (!days.length) return;
      const { ti, i } = shown(days, ctx), to = Math.max(0, Math.min(days.length - 1, i + (a?.by === -1 ? -1 : 1)));
      ctx.state.off = to - ti;
    },
    today(ctx) { ctx.state.off = 0; },
  },
  leftOut: { small: ["refresh", "view"], wide: ["view"] },
  timeline(ctx) { return midnights(ctx.now); },
  render(ctx) {
    const W = ctx.width, H = ctx.height, E = edge(ctx), days = ctx.state.days, size = ctx.size;
    const small = size === "small", flat = H < 160, roomW = W - 2 * E;
    const refresh = IconButton(M.size(40), { onClick: action("refresh") }, Icon("arrowClockwise", M.size(20), { tint: K.soft, contentDescription: "Refresh" }));
    if (!days.length) return Surface({ color: K.ground, contentColor: K.ink }, Column(M.fillMaxSize().padding(E), { verticalArrangement: Arrangement.spacedBy(8) },
      Row(M.fillMaxWidth(), { verticalAlignment: mid }, say("Trip plan", 17, Bold, K.ink, M.weight(1)), small ? null : refresh),
      say(ctx.loadError ? "Can't reach the trip site" : "Loading the plan", 15, Normal, K.soft, M, { maxLines: 2 })));
    const { ti, i, moved, mode, wait } = shown(days, ctx), d = days[i], view = VIEWS.includes(ctx.state.view) ? ctx.state.view : "plan";
    const link = SITE + "#d" + d.n;
    const meta = moved || mode === "on" ? sayDay(dayOf(d.date, "UTC"), ctx.locale) + (moved ? "" : " · today") : mode === "before" ? (wait === 1 ? "Tomorrow" : "In " + wait + " days") : "Trip done";
    const badgeSize = flat || size === "wide" || roomW < 200 ? 44 : 52;
    const badge = Column(M.size(badgeSize).background(K.badge, RoundedCornerShape(10)).semantics({ contentDescription: "Day " + d.n }), { verticalArrangement: Arrangement.Center, horizontalAlignment: Alignment.CenterHorizontally },
      say("DAY", 11, SemiBold, K.sand), say(d.n, badgeSize > 44 ? 24 : 20, Bold, K.onBadge, M, { fontFamily: FontFamily.Condensed, fontFeatureSettings: "tnum" }));
    const title = (lines, most = 20) => Text(d.title.toUpperCase(), M.fillMaxWidth(), { fontFamily: FontFamily.Condensed, fontWeight: Bold, color: K.ink, letterSpacing: 0, maxLines: lines, overflow: TextOverflow.Ellipsis, autoSize: TextAutoSize.StepBased({ minFontSize: 13, maxFontSize: most }) });
    const metaText = (m = M) => say(meta, 13, SemiBold, K.ter, m);
    // controls: earlier and later day, back to today (in the place of refresh while another day shows)
    const nav = (by, s = 40) => { const on = by < 0 ? i > 0 : i < days.length - 1;
      return IconButton(M.size(s), { onClick: action("shift", { by }), enabled: on }, Icon(by < 0 ? "caretLeft" : "caretRight", M.size(20), { tint: on ? K.ink : K.line, bold: true, contentDescription: by < 0 ? "Earlier day" : "Later day" })); };
    const today = (s = 40) => IconButton(M.size(s), { onClick: action("today") }, Icon("arrowCounterClockwise", M.size(20), { tint: K.ter, bold: true, contentDescription: "Back to today" }));
    const corner = moved ? today() : refresh;

    // the rows of each view
    const sec = (t, list) => list.map((x, j) => (j ? x : { ...x, sec: t }));
    const plan = (d.warn ? [{ label: "Heads up", text: d.warn, warn: true }] : []).concat(d.steps.map(s => ({ label: s.time, text: s.text })));
    const places = (d.stay ? [{ label: "Tonight", text: d.stay.en, sub: d.stay.zh, url: d.stay.url }] : []).concat(d.places.map(p => ({ label: TYPES[p.type] || "Place", text: p.en, sub: p.zh, url: p.url })));
    const tips = (d.warn && view !== "all" ? [{ label: "Heads up", text: d.warn, warn: true }] : []).concat(d.tips.map(t => ({ label: "Note", text: t })));
    const pick2 = { plan, places: places.length ? places : [{ label: "Places", text: "No places listed for this day" }], tips: tips.length ? tips : [{ label: "Notes", text: "No notes for this day" }],
      all: [...sec("Plan", plan), ...sec("Places", places), ...sec("Notes", d.tips.map(t => ({ label: "Note", text: t })))] };
    const rows = (pick2[view] || plan).map((s, j) => ({ ...s, id: d.n + view + j }));
    const listRows = (room, w) => {
      const ts = w < 200 ? 13 : 15, fs = ctx.fontScale;
      const lines = (t, size) => String(t).split(" ").reduce(([n, x], word) => { const c = [...word].reduce((a, ch) => a + (ch > "\u2E7F" ? 1 : 0.47), 0.47) * size * fs; return x + c > w - 4 ? [n + 1, c] : [n, x + c]; }, [1, 0])[0];
      const pitch = s => (s.sec ? 22 * fs : 0) + 17 * fs + 4 + lines(s.text, ts) * ts * 1.3 * fs + (s.sub ? lines(s.sub, 13) * 17 * fs : 0) + 8;
      const k = Math.max(1, ...rows.map((x, j) => j + 1).filter(n => Math.max(...rows.slice(0, n).map(pitch)) * n <= room));
      return LazyColumn(M.weight(1).fillMaxWidth(), items(rows, { key: s => s.id }, s =>
        Column(M.fillMaxWidth().fillParentMaxHeight(1 / k).clickable(openUrl(s.url || link)), { verticalArrangement: Arrangement.Center },
          s.sec ? say(s.sec.toUpperCase(), 13, Bold, K.soft, M.padding({ top: 4, bottom: 4 }), { fontFamily: FontFamily.Condensed }) : null,
          HorizontalDivider(M, { color: s.sec ? K.soft : K.line, thickness: 1 }),
          Column(M.weight(1).fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(2, Alignment.CenterVertically) },
            Row(M, { verticalAlignment: mid, horizontalArrangement: Arrangement.spacedBy(4) }, s.warn ? Icon("warning", M.size(14), { tint: K.ter }) : null, say(s.label.toUpperCase(), 13, Bold, K.ter)),
            say(s.text, ts, Normal, K.ink, M, { maxLines: 8 }),
            s.sub ? say(s.sub, 13, Normal, K.soft, M, { maxLines: 3 }) : null))));
    };
    const stayName = d.stay ? d.stay.en : i === 0 ? "On the plane" : "Home";
    const band = (m = M, n = 1) => Column(m.fillMaxWidth().heightIn({ min: 56 }).background(K.band, RoundedCornerShape(12)).clickable(d.stay?.url ? openUrl(d.stay.url) : openUrl(link)).padding({ horizontal: 14, vertical: 8 }), { verticalArrangement: Arrangement.spacedBy(2, Alignment.CenterVertically) },
      say("TONIGHT", 13, SemiBold, K.sand), say(stayName, 15, SemiBold, K.onBadge, M.fillMaxWidth(), { maxLines: n, autoSize: TextAutoSize.StepBased({ minFontSize: 12, maxFontSize: 15 }) }));
    const lane = () => Dots(M.fillMaxWidth(), { data: days.map((x, j) => mode === "after" || (mode === "on" && j <= ti) ? 1 : 0), columns: days.length, gap: 0.35, shape: "circle", color: K.dot, today: i });
    // the views: all 4 side by side where they fit, else 1 that steps on
    const tab = (v, m) => Box(m.height(36).clip(CircleShape).background(v === view ? K.badge : K.chip).selectable(v === view, action("view", { v })), { contentAlignment: Alignment.Center },
      say(NAMES[v], 13, SemiBold, v === view ? K.onBadge : K.ink));
    const nextView = VIEWS[(VIEWS.indexOf(view) + 1) % VIEWS.length];
    const step = m => Row(m.height(36).clip(CircleShape).background(K.badge).clickable(action("view", { v: nextView })).padding({ horizontal: 12 }).semantics({ contentDescription: "Showing " + NAMES[view] + ", next " + NAMES[nextView] }), { verticalAlignment: mid, horizontalArrangement: Arrangement.spacedBy(4, Alignment.CenterHorizontally) },
      say(NAMES[view], 13, SemiBold, K.onBadge), Icon("caretRight", M.size(14), { tint: K.onBadge, bold: true }));
    const barW = roomW - 8, twoRows = barW - 88 < 96;
    const bar = () => twoRows
      ? Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(8) }, Row(M.fillMaxWidth(), { verticalAlignment: mid }, nav(-1), Spacer(M.weight(1)), nav(1)), step(M.fillMaxWidth()))
      : Row(M.fillMaxWidth(), { verticalAlignment: mid, horizontalArrangement: Arrangement.spacedBy(4) }, nav(-1),
          barW - 88 >= 236 ? Row(M.weight(1), { horizontalArrangement: Arrangement.spacedBy(4) }, VIEWS.map(v => tab(v, M.weight(1)))) : step(M.weight(1)), nav(1));

    let body;
    if (flat) {
      body = Row(M.fillMaxSize().padding({ start: E - 8, end: E - 8, vertical: 12 }), { verticalAlignment: mid, horizontalArrangement: Arrangement.spacedBy(8) },
        nav(-1), Column(M.weight(1).clickable(openUrl(link)), { verticalArrangement: Arrangement.spacedBy(2) }, say(meta, 13, SemiBold, K.ter), title(1, 17)), nav(1), corner);
    } else if (size === "wide") {
      const left = Column(M.weight(0.5).fillMaxHeight(), { verticalArrangement: Arrangement.spacedBy(6) },
        Row(M.fillMaxWidth(), { verticalAlignment: mid }, Box(M.clickable(openUrl(link)), badge), Spacer(M.weight(1)), corner), Column(M.weight(1).fillMaxWidth().clickable(openUrl(link)), { verticalArrangement: Arrangement.spacedBy(6) }, metaText(), title(3, 20)));
      body = Row(M.fillMaxSize().padding({ start: E, end: E - 8, top: E - 4, bottom: E - 8 }), { horizontalArrangement: Arrangement.spacedBy(12) },
        left, Column(M.weight(0.5).fillMaxHeight(), { verticalArrangement: Arrangement.spacedBy(6) },
          Row(M.fillMaxWidth(), { verticalAlignment: mid }, nav(-1), (roomW - 12) / 2 - 80 >= 60 ? say(d.n + " of " + days.length, 13, SemiBold, K.soft, M.weight(1), { textAlign: TextAlign.Center }) : Spacer(M.weight(1)), nav(1)),
          H >= 180 ? Box(M.padding({ end: 8 }), lane()) : null, Spacer(M.weight(1)), Box(M.padding({ end: 8 }), band(M, 3))));
    } else if (small) {
      const s = roomW >= 120 ? 40 : 32;
      body = Column(M.fillMaxSize().padding({ start: E, end: E, top: E - 4, bottom: E - 8 }), { verticalArrangement: Arrangement.spacedBy(6) },
        Column(M.fillMaxWidth().clickable(openUrl(link)), { verticalArrangement: Arrangement.spacedBy(6) },
          Row(M.fillMaxWidth(), { verticalAlignment: mid, horizontalArrangement: Arrangement.spacedBy(8) }, badge, say(meta, 13, SemiBold, K.ter, M.weight(1), { maxLines: 2 })), title(2, 17)),
        Spacer(M.weight(1)),
        Row(M.fillMaxWidth(), { verticalAlignment: mid, horizontalArrangement: Arrangement.SpaceBetween }, nav(-1, s), moved ? today(s) : Box(M.size(s)), nav(1, s)));
    } else {
      const sideHead = roomW >= 200;
      const head = sideHead
        ? Row(M.fillMaxWidth(), { verticalAlignment: mid, horizontalArrangement: Arrangement.spacedBy(12) }, Box(M.clickable(openUrl(link)), badge),
            Column(M.weight(1).clickable(openUrl(link)), { verticalArrangement: Arrangement.spacedBy(2) }, metaText(), title(2, 20)), corner)
        : Column(M.fillMaxWidth(), { verticalArrangement: Arrangement.spacedBy(4) },
            Row(M.fillMaxWidth(), { verticalAlignment: mid }, Box(M.clickable(openUrl(link)), badge), Spacer(M.weight(1)), corner), Column(M.fillMaxWidth().clickable(openUrl(link)), { verticalArrangement: Arrangement.spacedBy(4) }, metaText(), title(2, 17)));
      const headH = sideHead ? 56 : badgeSize + 4 + 17 + 4 + 42;
      const showBand = H >= 280, showLane = size === "large" && H >= 400;
      const room = H - 2 * E - headH - 12 - (showBand ? 76 : 0) - (showLane ? 30 : 0) - (twoRows ? 96 : 52);
      const showList = room >= 80;
      body = Column(M.fillMaxSize().padding({ start: E, end: E - 8, top: E - 4, bottom: E - 4 }), { verticalArrangement: Arrangement.spacedBy(12) },
        head, showLane ? Box(M.padding({ end: 8 }), lane()) : null,
        Box(M.padding({ end: 0 }), bar()),
        showList ? Box(M.weight(1).padding({ end: 8 }), Column(M.fillMaxSize(), listRows(room, roomW - 8))) : Spacer(M.weight(1)),
        showBand ? Box(M.padding({ end: 8 }), band(M, 3)) : null);
    }
    return Surface({ color: K.ground, contentColor: K.ink }, body);
  },
};
