"use strict";
const $ = (s) => document.querySelector(s);
const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
// วันที่ปัจจุบันตามเวลาไทย รูปแบบ YYYY-MM-DD
const TODAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
function fmtDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
function fmtRange(a) {
  if (a.start === a.end) return fmtDate(a.start);
  return a.start.slice(0, 7) === a.end.slice(0, 7)
    ? `${Number(a.start.slice(8))}–${fmtDate(a.end)}`
    : `${fmtDate(a.start)} – ${fmtDate(a.end)}`;
}
const num = (n) => n.toLocaleString("th-TH-u-nu-latn", { maximumFractionDigits: 1 });
const hours = (list) => list.reduce((sum, a) => sum + (a.hours ?? 0), 0);
const isNext = (a) => a.end >= TODAY;

function setupTheme() {
  const root = document.documentElement, button = $("#theme");
  const label = () => button.setAttribute("aria-label", root.dataset.theme === "dark" ? "เปลี่ยนเป็นโหมดสว่าง" : "เปลี่ยนเป็นโหมดมืด");
  button.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.theme = root.dataset.theme; } catch {}
    label();
  });
  label();
}

// ไมโครกราฟิก: ทุกขีดและทุกจุดนับจากข้อมูลจริง
const marks = (n, on = () => false) => Array.from({ length: n }, (_, i) => el("i", { className: on(i) ? "on" : "" }));
function micro() {
  const day = (iso) => Date.parse(iso) / 864e5, first = day("2026-10-01"), span = day("2027-01-01") - first;
  document.querySelectorAll(".marks").forEach((m) => m.prepend(...marks(Number(m.dataset.n))));
  document.querySelectorAll(".ruler").forEach((r) => {
    const range = el("i"), from = day(r.dataset.from), to = day(r.dataset.to) + 1;
    range.style.left = `${(from - first) / span * 100}%`;
    range.style.width = `${(to - from) / span * 100}%`;
    r.append(range, ...["2026-10-01", "2026-11-01", "2026-12-01"].map((d, k) => {
      const label = el("span", { textContent: MONTHS[9 + k] });
      label.style.left = `${(day(d) - first) / span * 100}%`;
      return label;
    }));
  });
}

function summary(items, types, isLead) {
  const lead = items.filter(isLead), next = items.filter(isNext), noHours = items.filter((a) => a.hours == null);
  if (items.length) {
    const first = items.reduce((a, b) => (a.start < b.start ? a : b)), last = items.reduce((a, b) => (a.end > b.end ? a : b));
    $("#period").textContent = `${fmtDate(first.start)} ถึง ${fmtDate(last.end)}`;
  }
  const card = (label, value, unit, note, count, on) => el("div", {}, el("dt", { textContent: label }),
    el("dd", {}, value, el("small", { textContent: unit })), ...(note ? [el("dd", { className: "note", textContent: note })] : []),
    el("dd", { className: "marks bar", ariaHidden: "true" }, ...marks(count, on)));
  $("#cards").append(
    card("กิจกรรมทั้งหมด", num(items.length), "ครั้ง", next.length && `รวม ${next.length} ครั้งที่ยังไม่เสร็จ`, items.length, (i) => i < items.length - next.length),
    card("ชั่วโมงสะสม", num(hours(items)), "ชม.", noHours.length && `ไม่รวม ${noHours.length} ครั้งที่ไม่ได้ระบุชั่วโมง`, Math.round(hours(items)), () => true),
    card("เป็นวิทยากรหรือผู้จัด", num(lead.length), "ครั้ง", "", items.length, (i) => i < lead.length));

  const groups = types.map((type) => ({ type, list: items.filter((a) => a.type === type).sort((a, b) => isLead(b) - isLead(a) || a.start.localeCompare(b.start)) }));
  const hint = "เลือกแถบสีเพื่อดูว่าเป็นกิจกรรมใด แต่ละช่องคือ 1 กิจกรรม";
  let pinned = null;
  const show = (a) => {
    const out = $("#readout");
    out.replaceChildren();
    if (!a) return out.append(el("span", { textContent: hint }));
    out.append(el("b", { textContent: a.title }), el("span", { textContent: `${fmtRange(a)}, ${a.role}, ${a.hours == null ? "ไม่ได้ระบุชั่วโมง" : num(a.hours) + " ชั่วโมง"}` }));
  };
  function draw(unit) {
    pinned = null; show(null);
    const size = (a) => (unit === "count" ? 1 : a.hours ?? 0);
    const total = (g) => g.list.reduce((s, a) => s + size(a), 0);
    const max = Math.max(1, ...groups.map(total));
    $("#chart").replaceChildren(...groups.map((g) => {
      const track = el("div", { className: "track" }), sum = total(g);
      if (!g.list.length) track.append(el("span", { className: "none", textContent: "ยังไม่มี" }));
      else {
        const bar = el("div", { className: "bar" });
        bar.style.width = `calc((100% - 4rem) * ${sum / max})`;
        for (const a of g.list.filter(size)) {
          const slat = el("button", { type: "button", className: "slat" + (isLead(a) ? " lead" : "") });
          slat.style.flexGrow = size(a);
          slat.setAttribute("aria-label", `${a.title}, ${a.role}`);
          slat.setAttribute("aria-pressed", "false");
          slat.onmouseenter = slat.onfocus = () => show(a);
          slat.onmouseleave = slat.onblur = () => show(pinned);
          slat.onclick = () => {
            pinned = pinned === a ? null : a;
            document.querySelectorAll(".slat").forEach((s) => s.setAttribute("aria-pressed", String(s === slat && pinned === a)));
            show(a);
          };
          bar.append(slat);
        }
        track.append(bar, el("span", { className: "val", textContent: num(sum) }));
      }
      const name = g.list.length ? el("a", { href: `activities.html?type=${encodeURIComponent(g.type)}`, textContent: g.type }) : el("span", { textContent: g.type });
      return el("div", { className: "row" }, name, track);
    }));
  }
  const buttons = document.querySelectorAll("[data-unit]");
  buttons.forEach((b) => b.addEventListener("click", () => {
    buttons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    draw(b.dataset.unit);
  }));
  draw("count");
  $("#chart-table").append(...groups.map((g) => el("tr", {}, el("th", { scope: "row", textContent: g.type }),
    el("td", { className: "num", textContent: num(g.list.length) }), el("td", { className: "num", textContent: num(hours(g.list)) }))));
  $("#home").hidden = false;
}

function activities(items, types, isLead) {
  const form = $("#filters"), query = new URLSearchParams(location.search);
  const years = [...new Set(items.flatMap((a) => [a.start.slice(0, 4), a.end.slice(0, 4)]))].sort().reverse();
  const fill = (select, all, values) => {
    select.append(new Option(all, ""), ...values.map((v) => new Option(v, v)));
    if (values.includes(query.get(select.name))) select.value = query.get(select.name);
  };
  fill(form.elements.type, "ทุกประเภท", types);
  fill(form.elements.year, "ทุกปี", years);
  let newest = query.get("sort") !== "asc";
  function render() {
    const type = form.elements.type.value, year = form.elements.year.value;
    const list = items.filter((a) => (!type || a.type === type) && (!year || a.start.startsWith(year) || a.end.startsWith(year)))
      .sort((a, b) => a.start.localeCompare(b.start) * (newest ? -1 : 1));
    $("#rows").replaceChildren(...list.map((a) => {
      const cell = (label, className, ...kids) => { const td = el("td", { className }, ...kids); if (label) td.dataset.label = label; return td; };
      return el("tr", {},
        cell("", "date", fmtRange(a)),
        cell("", "title", a.title, el("span", { className: "org", textContent: a.organizer })),
        cell("ประเภท", "", a.type),
        cell("บทบาท", "role", el("span", {}, el("i", { className: isLead(a) ? "lead" : "" }), a.role)),
        cell("ชั่วโมง", "num", a.hours == null ? "–" : num(a.hours), el("span", { className: "marks bar", ariaHidden: "true" }, ...marks(Math.ceil(a.hours ?? 0), (i) => i + 1 <= a.hours))),
        cell("สถานะ", "", el("span", { className: "tag" + (isNext(a) ? " next" : ""), textContent: !isNext(a) ? "เสร็จแล้ว" : a.start <= TODAY ? "วันนี้" : "กำลังจะถึง" })));
    }));
    $("#count").textContent = `${num(list.length)} กิจกรรม ${num(hours(list))} ชั่วโมง`;
    $("#order").textContent = newest ? "เรียงจากใหม่ไปเก่า" : "เรียงจากเก่าไปใหม่";
    $("#date-head").setAttribute("aria-sort", newest ? "descending" : "ascending");
    $("#empty").hidden = list.length > 0;
    $(".list").hidden = !list.length;
    const q = new URLSearchParams();
    if (type) q.set("type", type);
    if (year) q.set("year", year);
    if (!newest) q.set("sort", "asc");
    history.replaceState(null, "", location.pathname + (q.size ? "?" + q : ""));
  }
  form.addEventListener("change", render);
  form.addEventListener("submit", (e) => e.preventDefault());
  $("#order").addEventListener("click", () => { newest = !newest; render(); });
  render();
  $("#list").hidden = false;
  if (query.get("type")) $("#list-title").scrollIntoView();
}

// เส้นทางหมุนเวียน: หน่วยงานเรียงต่อกันตามจำนวนเดือน แสดงแถวละ 1 ปีงบประมาณ (ต.ค.–ก.ย.)
function rotation(data) {
  const [startY, startM] = data.start.split("-").map(Number), [y, m] = TODAY.split("-").map(Number);
  const now = (y - startY) * 12 + m - startM, total = data.units.reduce((s, u) => s + u.months, 0);
  const month = (i) => { const k = startM - 1 + i; return `${MONTHS[k % 12]} ${startY + 543 + Math.floor(k / 12)}`; };
  $("#ft").textContent = `เส้นทางสั่งสมประสบการณ์ ${total} เดือน`;
  $("#prog").textContent = `เดือนที่ ${Math.min(Math.max(now + 1, 0), total)} จาก ${total}`;
  const rows = Array.from({ length: Math.ceil(total / 12) }, (_, i) =>
    el("div", { className: "fy" }, el("span", { textContent: startY + 544 + i, title: "ปีงบประมาณ" })));
  const select = (u, a, b, status) => {
    document.querySelectorAll(".unit").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.no === u.no)));
    $("#say").replaceChildren(el("b", { textContent: u.name }), el("span", { textContent: `${month(a)} ถึง ${month(b)}, ${u.months} เดือน, ${status}` }));
    const mark = $("#tape i");
    mark.style.left = `${a / total * 100}%`;
    mark.style.width = `${u.months / total * 100}%`;
    $("#fader").value = current;
    $("#fader").setAttribute("aria-valuetext", `${u.name}, ${status}`);
  };
  const picks = [];
  const pick = (i) => {
    current = (i + picks.length) % picks.length;
    picks[current]();
  };
  let at = 0, current = 0;
  for (const [i, u] of data.units.entries()) {
    const a = at, b = at + u.months - 1;
    at = b + 1;
    const [cls, status] = b < now ? ["done", "ผ่านแล้ว"] : a <= now ? ["now", "กำลังปฏิบัติ"] : ["", "ยังไม่ถึง"];
    for (let p = a; p <= b;) {
      const row = Math.floor(p / 12), end = Math.min(b, row * 12 + 11);
      const unit = el("button", { type: "button", className: `unit ${cls}`, textContent: u.no, title: u.name, onclick: () => pick(i) });
      const pips = el("span", { className: "pips", ariaHidden: "true" }, ...marks(end - p + 1, (k) => p + k <= now));
      unit.append(pips);
      unit.style.gridColumn = `${p % 12 + 2} / span ${end - p + 1}`;
      unit.dataset.no = u.no;
      unit.style.setProperty("--i", row);
      unit.setAttribute("aria-label", `${u.name}, ${status}`);
      unit.setAttribute("aria-pressed", "false");
      rows[row].append(unit);
      p = end + 1;
    }
    picks.push(() => select(u, a, b, status));
    $("#names").append(el("li", { className: cls }, el("b", { textContent: u.no }), el("span", { textContent: u.name }), el("small", { textContent: `${month(a)} ถึง ${month(b)}` })));
    if (cls === "now") current = i;
  }
  $("#scale").append(...rows.map((_, i) => el("span", { textContent: startY + 544 + i })));
  $("#grid").append(el("div", { className: "fy months", ariaHidden: "true" }, el("span"), ...Array.from({ length: 12 }, (_, i) => el("span", { textContent: MONTHS[(startM - 1 + i) % 12] }))), ...rows);
  $("#fader").max = picks.length - 1;
  $("#fader").oninput = (e) => pick(Number(e.target.value));
  addEventListener("beforeprint", () => { $("#all").open = true; });
  $("#prev").onclick = () => pick(current - 1);
  $("#next").onclick = () => pick(current + 1);
  pick(current);
}

async function load(path) {
  const res = await fetch(path, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

async function main() {
  setupTheme();
  micro();
  try {
    const [data, route] = await Promise.all([load("data/activities.json"), $("#frame") ? load("data/rotation.json") : null]);
    const items = data.activities.filter((a) => a.public !== false);
    // ประเภทใหม่ที่ไม่อยู่ในรายการ ให้ต่อท้ายเพื่อไม่ให้ยอดรวมหาย
    const types = [...new Set([...data.types, ...items.map((a) => a.type)])];
    const isLead = (a) => data.leadRoles.includes(a.role);
    $("#exported").textContent = fmtDate(data.exported);
    if (route) {
      rotation(route);
      $("#n").textContent = num(items.length);
      $("#h").textContent = num(hours(items));
    } else {
      summary(items, types, isLead);
      activities(items, types, isLead);
    }
  } catch (err) {
    console.error(err);
    $("#message").textContent = "โหลดข้อมูลไม่ได้ ตรวจอินเทอร์เน็ตแล้วโหลดหน้านี้ใหม่";
    $("#message").hidden = false;
    if ($("#frame")) $("#frame").hidden = $("#totals").hidden = true;
  }
}
main();
