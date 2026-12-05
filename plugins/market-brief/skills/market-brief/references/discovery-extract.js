await (async () => {
  const fnv1a = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0"); };
  // Rows are the ranked pair links: href "/<chain>/<pair>" with text starting "#<rank>".
  // Class names are hashed (dsp-*) since Nov 2026, so match on structure, not classes.
  // The legacy .ds-dex-table layout is tried first.
  const chainPath = location.pathname.split("/")[1] || "";
  const pairHref = new RegExp("^/" + chainPath + "/[^/?#]+$");
  const queryRows = () => {
    const legacy = [...document.querySelectorAll(".ds-dex-table > a[href]")];
    if (legacy.length) return legacy;
    return [...document.querySelectorAll('a[href^="/' + chainPath + '/"]')].filter(a =>
      !a.closest("li, nav, header") &&
      pairHref.test((a.getAttribute("href") || "").split("?")[0]) &&
      /^#\d+/.test((a.innerText || "").trim()));
  };
  const blocked = () => /just a moment|attention required/i.test(document.title) || !!document.querySelector('iframe[src*="challenges.cloudflare.com"], .cf-turnstile, #challenge-form') || /verify you are human/i.test(document.body ? document.body.innerText : "");
  const started = Date.now();
  let rows = [];
  while (Date.now() - started < 20000) {
    rows = queryRows();
    if (rows.length || blocked()) break;
    await new Promise(r => setTimeout(r, 500));
  }
  await new Promise(r => setTimeout(r, 1500));
  rows = queryRows();
  const text = document.body ? document.body.innerText : "";
  const slugs = rows.map(a => (a.getAttribute("href") || "").split("?")[0].split("/").pop());
  return {
    extractor: "market-brief/discovery-extract@2",
    url: location.href,
    origin: location.origin,
    path: location.pathname,
    params: Object.fromEntries(new URL(location.href).searchParams),
    title: document.title,
    observedAt: new Date().toISOString(),
    challenge: blocked(),
    filtersIndicator: (text.match(/Filters\s*\d+/) || [null])[0],
    rankBy: new URL(location.href).searchParams.get("rankBy"),
    rowCount: rows.length,
    nextPage: !!document.querySelector('a[href*="/page-2"]'),
    slugs,
    checksum: fnv1a(slugs.join("\n")),
  };
})()
