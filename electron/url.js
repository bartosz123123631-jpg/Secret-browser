function normalize(input) {
  const raw = String(input || "").trim();
  if (!raw) return { type: "empty" };
  if (/[\u0000-\u001F]/.test(raw)) return { type: "blocked" };

  const lower = raw.toLowerCase();
  if (lower === "niger://newtab" || lower === "about:newtab") {
    return { type: "newtab" };
  }

  if (/^(javascript|data|file|vbscript|blob|chrome|devtools|electron|about):/i.test(raw)) {
    return { type: "blocked" };
  }

  if (/^mailto:/i.test(raw)) {
    return { type: "external", url: raw };
  }

  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    if (/^https?:\/\//i.test(raw)) return { type: "url", url: raw };
    return { type: "blocked" };
  }

  const isLocal =
    /^(localhost|(\d{1,3}\.){3}\d{1,3})(:\d+)?([/?#].*)?$/i.test(raw);
  const isHost = /^[^\s/]+\.[a-z]{2,}([/?#].*)?$/i.test(raw);

  if (isLocal) return { type: "url", url: "http://" + raw };
  if (isHost && !raw.includes(" ")) return { type: "url", url: "https://" + raw };

  return {
    type: "search",
    query: raw,
    url: "https://www.google.com/search?hl=pl&q=" + encodeURIComponent(raw),
  };
}

function isHttp(url) {
  return /^https?:\/\//i.test(String(url || ""));
}

module.exports = { normalize, isHttp };
