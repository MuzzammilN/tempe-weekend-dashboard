(function () {
  "use strict";
  var data = window.WEEKEND_DATA;
  var PICKS_KEY = "tempe-weekend-picks";
  var state = { day: "", category: "", freeOnly: false, tempeOnly: false, picksOnly: false };

  function loadPicks() {
    try { return new Set(JSON.parse(localStorage.getItem(PICKS_KEY) || "[]")); }
    catch (e) { return new Set(); }
  }
  var picks = loadPicks();
  function savePicks() {
    try { localStorage.setItem(PICKS_KEY, JSON.stringify(Array.from(picks))); } catch (e) {}
    document.getElementById("picks-count").textContent = String(picks.size);
  }
  function eventKey(ev) { return ev.date + "|" + ev.title.toLowerCase() + "|" + ev.startTime.toLowerCase(); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtDay(iso, style) {
    var d = new Date(iso + "T12:00:00");
    return d.toLocaleDateString("en-US", style || { weekday: "long", month: "short", day: "numeric" });
  }

  // Header + weekend label
  var first = data.days[0], last = data.days[data.days.length - 1];
  document.getElementById("weekend-label").textContent =
    fmtDay(first) + " – " + fmtDay(last) + " · " + data.events.length + " events in and around Tempe";

  // Weather: live from Open-Meteo, fallback to seeded forecast
  function renderWeather(list, note) {
    document.getElementById("weather").innerHTML = list.map(function (w) {
      return '<div class="wx"><div class="day">' + esc(fmtDay(w.date, { weekday: "short", month: "short", day: "numeric" })) + "</div>" +
        '<div class="temps">' + Math.round(w.high) + "° / " + Math.round(w.low) + "°F</div>" +
        '<div class="meta">' + (w.precipChance != null ? "Rain chance " + Math.round(w.precipChance) + "%" : "") +
        (w.summary ? "<br>" + esc(w.summary) : "") + "</div></div>";
    }).join("");
    document.getElementById("weather-note").textContent = note;
  }
  renderWeather(data.weatherFallback, "Seeded forecast — checking live weather…");
  var wxUrl = "https://api.open-meteo.com/v1/forecast?latitude=33.4255&longitude=-111.94" +
    "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
    "&temperature_unit=fahrenheit&timezone=America%2FPhoenix" +
    "&start_date=" + first + "&end_date=" + last;
  fetch(wxUrl).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) {
      var d = j.daily;
      if (!d || !d.time || !d.time.length) throw new Error("no daily data");
      var list = d.time.map(function (date, i) {
        var fb = data.weatherFallback.filter(function (w) { return w.date === date; })[0];
        return {
          date: date,
          high: d.temperature_2m_max[i],
          low: d.temperature_2m_min[i],
          precipChance: d.precipitation_probability_max ? d.precipitation_probability_max[i] : null,
          summary: fb ? fb.summary : ""
        };
      });
      renderWeather(list, "Live forecast for Tempe via Open-Meteo.");
    })
    .catch(function () {
      renderWeather(data.weatherFallback, "Seeded forecast (live weather unavailable).");
    });

  // Filters
  var dayFilters = document.getElementById("day-filters");
  var dayOptions = [{ value: "", label: "All weekend" }].concat(data.days.map(function (d) {
    return { value: d, label: fmtDay(d, { weekday: "short", month: "short", day: "numeric" }) };
  }));
  dayFilters.innerHTML = dayOptions.map(function (o) {
    return '<button type="button" class="chip" data-day="' + esc(o.value) + '" aria-pressed="' + (o.value === "" ? "true" : "false") + '">' + esc(o.label) + "</button>";
  }).join("");
  dayFilters.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-day]");
    if (!btn) return;
    state.day = btn.getAttribute("data-day");
    dayFilters.querySelectorAll(".chip").forEach(function (c) {
      c.setAttribute("aria-pressed", c === btn ? "true" : "false");
    });
    render();
  });

  var catSelect = document.getElementById("category-filter");
  Array.from(new Set(data.events.map(function (e) { return e.category; }))).sort().forEach(function (c) {
    var opt = document.createElement("option");
    opt.value = c; opt.textContent = c;
    catSelect.appendChild(opt);
  });
  catSelect.addEventListener("change", function () { state.category = catSelect.value; render(); });
  document.getElementById("free-only").addEventListener("change", function (e) { state.freeOnly = e.target.checked; render(); });
  document.getElementById("tempe-only").addEventListener("change", function (e) { state.tempeOnly = e.target.checked; render(); });
  document.getElementById("picks-only").addEventListener("change", function (e) { state.picksOnly = e.target.checked; render(); });

  function matches(ev) {
    if (state.day && ev.date !== state.day) return false;
    if (state.category && ev.category !== state.category) return false;
    if (state.freeOnly && ev.price !== "Free") return false;
    if (state.tempeOnly && ev.city !== "Tempe") return false;
    if (state.picksOnly && !picks.has(eventKey(ev))) return false;
    return true;
  }

  function card(ev) {
    var key = eventKey(ev);
    var saved = picks.has(key);
    return '<article class="card"><div class="card-top"><span class="time">' + esc(ev.startTime) + "</span>" +
      '<button type="button" class="save" data-save="' + esc(key) + '" aria-pressed="' + saved + '" aria-label="' +
      (saved ? "Remove from my picks" : "Save to my picks") + '" title="' + (saved ? "Saved" : "Save") + '">' +
      (saved ? "★" : "☆") + "</button></div>" +
      "<h3>" + esc(ev.title) + "</h3>" +
      '<p class="venue">' + esc(ev.venue) + " · " + esc(ev.city) + "</p>" +
      (ev.blurb ? '<p class="blurb">' + esc(ev.blurb) + "</p>" : "") +
      '<div class="tags"><span class="tag">' + esc(ev.category) + "</span>" +
      (ev.price ? '<span class="tag' + (ev.price === "Free" ? " free" : "") + '">' + esc(ev.price) + "</span>" : "") +
      "</div>" +
      (ev.sourceUrl ? '<a class="source" href="' + esc(ev.sourceUrl) + '" target="_blank" rel="noopener">Source listing ↗</a>' : "") +
      "</article>";
  }

  function render() {
    var visible = data.events.filter(matches);
    document.getElementById("count").textContent =
      "Showing " + visible.length + " of " + data.events.length + " events";
    document.getElementById("empty").hidden = visible.length > 0;
    document.getElementById("events").innerHTML = data.days.map(function (day) {
      var dayEvents = visible.filter(function (e) { return e.date === day; });
      if (!dayEvents.length) return "";
      return '<h2 class="day-head">' + esc(fmtDay(day)) + '</h2><div class="grid">' +
        dayEvents.map(card).join("") + "</div>";
    }).join("");
  }

  document.getElementById("events").addEventListener("click", function (e) {
    var btn = e.target.closest("[data-save]");
    if (!btn) return;
    var key = btn.getAttribute("data-save");
    if (picks.has(key)) picks.delete(key); else picks.add(key);
    savePicks();
    render();
  });

  savePicks();
  render();
})();
