// Baby countdown: days to the planned delivery, pregnancy week, trimester, baby's size.
const DUE = [2027, 7, 14];   // planned delivery. It comes once: the year is fixed
// size of the baby by completed week 4...40: [name, length cm, weight g]
const FRUIT = [["a poppy seed", .1, 0], ["a sesame seed", .2, 0], ["a lentil", .6, 0], ["a blueberry", 1.3, 1], ["a raspberry", 1.6, 1], ["a cherry", 2.3, 2], ["a strawberry", 3.1, 4], ["a fig", 4.1, 7], ["a lime", 5.4, 14], ["a pea pod", 7.4, 23], ["a lemon", 8.7, 43], ["an apple", 10.1, 70], ["an avocado", 11.6, 100], ["a pear", 13, 140], ["a bell pepper", 14.2, 190], ["a mango", 15.3, 240], ["a banana", 25.6, 300], ["a carrot", 26.7, 360], ["a papaya", 27.8, 430], ["a grapefruit", 28.9, 500], ["a corn cob", 30, 600], ["a rutabaga", 34.6, 660], ["a spring onion", 35.6, 760], ["a cauliflower", 36.6, 875], ["an eggplant", 37.6, 1000], ["a butternut squash", 38.6, 1150], ["a cabbage", 39.9, 1300], ["a coconut", 41.1, 1500], ["a jicama", 42.4, 1700], ["a pineapple", 43.7, 1900], ["a cantaloupe", 45, 2150], ["a honeydew", 46.2, 2380], ["a romaine", 47.4, 2620], ["a chard bunch", 48.6, 2860], ["a leek", 49.8, 3080], ["a mini melon", 50.7, 3290], ["a small pumpkin", 51.2, 3460]];
const MILES = [["2nd trimester starts", 14], ["Halfway there", 20], ["3rd trimester starts", 28], ["Full term", 37]];   // [name, week]
const TRI = ["#E4604F", "#E9A23B", "#4FA987"];   // dot color of each trimester
// from parts.js, as it is
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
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
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const { t, second, hero, pair, tile, root: base } = system({ ground: P("#FFF3EA", "#2B1B22"), well: P("#FBE3D3", "#3C2730"), ink: P("#2B1B20", "#FFF1E8"), gray: P("#2B1B20B3", "#FFF1E8B3"), accent: P("#C23A2B", "#FF8E7A"), muted: P("#2B1B208C", "#FFF1E88C") });

// everything the widget shows, worked out once from ctx
const facts = ctx => {
  const L = ctx.locale, today = dayOf(ctx.now, ctx.timeZone), due = dayAt(...DUE), start = due - 280, n = due - today;
  const el = Math.min(280, Math.max(0, today - start)), wk = Math.floor(el / 7), tri = wk < 14 ? 1 : wk < 28 ? 2 : 3, fr = FRUIT[Math.min(40, Math.max(4, wk)) - 4];
  const num = x => new Intl.NumberFormat(L, { maximumFractionDigits: 2 }).format(x), g = fr[2];
  return { L, today, due, start, n, el, wk, tri, fr,
    weekTxt: el >= 280 ? "Week 40" : "Week " + wk + "+" + (el % 7), triTxt: ["1st", "2nd", "3rd"][tri - 1] + " trimester",
    size: (fr[1] < 1 ? Math.round(fr[1] * 10) + " mm" : num(fr[1]) + " cm") + " · " + (g < 1 ? "< 1 g" : g >= 1000 ? num(g / 1000) + " kg" : g + " g") };
};

widget = {
  layout: 2,
  initialState: {}, refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {},
  render(ctx) {
    const f = ctx.family, k = facts(ctx), { L, n, wk, fr } = k, wide = f === "extraWide", W = f === "small" ? 122 : wide ? 335 : 302;
    const root = { ...base, align: "leading", spacing: 0 }, gap = (m = 8) => Spacer({ minLength: m });
    const big = f === "small" || f === "medium" ? 34 : 48;
    const days = n > 0 ? hero("Days to go", String(n), big, { privacy: true }) : n === 0 ? hero("Baby due", "Today", big) : hero("Days past due", String(-n), big, { privacy: true });
    const dots = cols => Dots({ data: Array.from({ length: 40 }, (_, i) => (i <= wk ? TRI[i < 14 ? 0 : i < 28 ? 1 : 2] : 0)), columns: cols, gap: 0.3, today: Math.min(wk, 39), width: W });
    const sides = (a, b) => VStack({ align: "trailing", spacing: 6 }, t(k.weekTxt, a, "semibold"), second(k.triTxt, b));
    const fruit = (font, o = {}) => HStack({ spacing: 12, ...LEFT }, o.tile ? tile("baby") : null, pair("Size of " + fr[0], k.size, font));
    const row = (a, b) => HStack({ height: 32, ...LEFT }, second(a, 15), gap(8), t(b, 15, "semibold", { minScale: 0.8 }));
    const step = k.tri < 3 ? row("Next trimester", "in " + count(k.start + (k.tri === 1 ? 91 : 189) - k.today, "day")) : row("Full term from", sayDay(k.start + 259, L, { day: "numeric", month: "short" }));
    const facts2 = VStack({ spacing: 0 }, row("Due date", sayDay(k.due, L, { weekday: "short", day: "numeric", month: "short", year: "numeric" })), step);
    const miles = VStack({ spacing: 8 }, t("Milestones", 17, "semibold", LEFT), VStack({ spacing: 0 }, MILES.map(([name, w]) => {
      const day = k.start + w * 7, s = day - k.today;
      return HStack({ height: 52, ...LEFT }, pair(name, "Week " + w + " · " + sayDay(day, L, { day: "numeric", month: "short" }), 15), gap(8), second(s > 0 ? "in " + count(s, "day") : "Done", 15, { fixedSize: true })); })));
    const head = HStack({ align: "top", ...LEFT }, days, gap(8), sides(17, 15));
    if (f === "small") return VStack(root, days, gap(6), VStack({ align: "leading", spacing: 6 }, t(k.weekTxt, 15, "semibold"), second(k.triTxt, 13)), gap(6), dots(20));
    if (f === "medium") return VStack(root, HStack({ align: "top", ...LEFT }, days, gap(8), sides(15, 13)), gap(6), fruit(15), gap(6), dots(40));
    if (f === "large") return VStack(root, head, gap(12), dots(20), gap(12), fruit(15, { tile: true }), gap(12), facts2);
    if (wide) return HStack({ ...root, align: "top", spacing: 32 }, VStack({ align: "leading", spacing: 0, width: W, maxHeight: "infinity" }, head, gap(12), dots(20), gap(12), fruit(15, { tile: true })), VStack({ align: "leading", spacing: 0, width: W, maxHeight: "infinity" }, facts2, gap(12), miles));
    return VStack(root, head, gap(12), dots(20), gap(12), fruit(15, { tile: true }), gap(12), facts2, gap(12), miles);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const k = facts(ctx); return Gauge({ value: k.el, max: 280, valueLabel: String(Math.max(0, k.n)), label: "days", style: "circularCapacity" }); },
    rectangular: ctx => { const k = facts(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      HStack({ spacing: 4 }, Icon("baby", { font: 14, style: "fill" }), t("Baby", 15, "semibold")), t(k.n > 0 ? count(k.n, "day") + " to go" : "Due date", 15), Progress({ value: k.el, total: 280 })); },
    inline: ctx => { const k = facts(ctx); return Text(k.n > 0 ? "Baby in " + count(k.n, "day") : "Baby due today", { lineLimit: 1 }); },
  },
};
