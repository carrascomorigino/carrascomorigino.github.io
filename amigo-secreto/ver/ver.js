// /amigo-secreto/ver/#p=<token>&k=<PIN> and /amigo-secreto/ver/#v=<token> (old, no PIN):
// the secret-friend link sent by WhatsApp from the "Amigo secreto" draw app
// (repo amigo-secreto, index.html). The token is after "#", so the server never
// gets it. This page has no analytics, and its CSP blocks every
// network request (connect-src 'none'), so the names stay on the phone.
// (WhatsApp does get the link and the PIN: they are in the wa.me messages.)
//
// #p= format (must match encPin() in ../index.html):
//   base64url([version 1 or 2][salt 16][iv 12][AES-GCM ciphertext + 16-byte tag])
//   key = PBKDF2-SHA256(PIN, salt, PIN_ROUNDS[version]) -> AES-GCM 256,
//   additionalData = [version]. Version 1: the plaintext is padded with 0 bytes to a multiple
//   of PIN_BLOCK. Version 2 (what the app makes now): no padding, so the link is short.
//   The app puts the PIN in the link ("&k=<PIN>"), so the page opens it by itself. Links
//   with no "&k=" (older ones) ask for the PIN. Whoever has the whole link can read it;
//   without the PIN part, an offline guess of all 31^6 PINs costs hours of a strong GPU.
//
// #v= format (old links, still opened without a PIN; the app no longer makes them):
//   base64url of [k, b0^k, b1^((k+7)&255), b2^((k+14)&255), ...]. It only hides
//   the names from a quick look; it is not encryption.
//
// Both carry the UTF-8 text "giver\nreceiver" or "giver\nreceiver\n1" (1 = test draw).

const MAX_TOKEN = 1000;
const MAX_NAME = 60;
// Control and bidi-override characters: a crafted link must not reorder or hide text.
const UNSAFE_CHARS = /[\u0000-\u001f\u007f-\u009f‎‏‪-‮⁦-⁩]/g;
// Iterations per #p= version. A new version can raise them without breaking old links.
const PIN_ROUNDS = { 1: 600000, 2: 600000 };
const PIN_HEADER = 1 + 16 + 12;
const PIN_TAG = 16;
const PIN_BLOCK = 128;
// Same alphabet as makePin() in the app: no 0, O, 1, I, L.
const PIN_RE = /^[A-HJKMNP-Z2-9]{6}$/;

function tokenBytes(token) {
  const base64 = token.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "===".slice((base64.length + 3) % 4);
  const binary =
    typeof atob === "function"
      ? atob(padded)
      : Buffer.from(padded, "base64").toString("binary");
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

function validToken(token) {
  return (
    typeof token === "string" &&
    token.length > 0 &&
    token.length <= MAX_TOKEN &&
    /^[A-Za-z0-9_-]+$/.test(token)
  );
}

// Pure: {giver, receiver, test} for the decoded bytes, or null. Shared by #v= and #p=.
function parsePayload(bytes) {
  let parts;
  try {
    parts = new TextDecoder("utf-8", { fatal: true }).decode(bytes).split("\n");
  } catch (e) {
    return null;
  }
  if (!(parts.length === 2 || (parts.length === 3 && parts[2] === "1"))) return null;
  const giver = parts[0].replace(UNSAFE_CHARS, "").trim();
  const receiver = parts[1].replace(UNSAFE_CHARS, "").trim();
  if (!giver || !receiver || giver.length > MAX_NAME || receiver.length > MAX_NAME) return null;
  return { giver, receiver, test: parts.length === 3 };
}

// Pure: {giver, receiver, test} for an old #v= token, or null when it is not valid.
// Tested in tests/amigo_secreto.test.js.
function decodeSecret(token) {
  if (!validToken(token)) return null;
  try {
    const a = tokenBytes(token);
    if (a.length < 4) return null;
    const k = a[0];
    const u = new Uint8Array(a.length - 1);
    for (let i = 0; i < u.length; i++) u[i] = a[i + 1] ^ ((k + i * 7) & 255);
    return parsePayload(u);
  } catch (e) {
    return null;
  }
}

// Pure: the token of an old "#v=..." hash, or "".
function tokenFromHash(hash) {
  const m = /^#v=([A-Za-z0-9_-]+)$/.exec(hash || "");
  return m ? m[1] : "";
}

// Pure: the token of a PIN "#p=..." hash, or "". The hash can also carry the PIN:
// "#p=<token>&k=<PIN>" (the app puts the PIN in the link; older links have no "&k=").
function pinTokenFromHash(hash) {
  const m = /^#p=([A-Za-z0-9_-]+)(?:&k=[A-Za-z0-9]{6})?$/.exec(hash || "");
  return m ? m[1] : "";
}

// Pure: the PIN inside a "#p=<token>&k=<PIN>" hash, or "" (no PIN, or not a possible PIN).
function pinFromHash(hash) {
  const m = /^#p=[A-Za-z0-9_-]+&k=([A-Za-z0-9]{6})$/.exec(hash || "");
  return m ? normalizePin(m[1]) : "";
}

// Pure: what the person typed -> the PIN, or "" when it cannot be one.
// Accepts lower case, spaces and dashes ("k7m 4qp", "K7M-4QP"), and the whole
// pasted WhatsApp message ("... PIN de tu amigo secreto: K7M4QP ...").
function normalizePin(text) {
  const raw = String(text || "");
  const pin = raw.toUpperCase().replace(/[\s-]/g, "");
  if (PIN_RE.test(pin)) return pin;
  const m = /PIN[^:\n]*:\s*([A-Za-z0-9]{6})(?![A-Za-z0-9])/i.exec(raw);
  const pasted = m ? m[1].toUpperCase() : "";
  return PIN_RE.test(pasted) ? pasted : "";
}

// Pure: true when a #p= token has a known version and a possible length.
function pinTokenOk(token) {
  if (!validToken(token)) return false;
  let a;
  try {
    a = tokenBytes(token);
  } catch (e) {
    return false;
  }
  const body = a.length - PIN_HEADER - PIN_TAG;
  // Version 1 is padded to PIN_BLOCK bytes; version 2 (short links) has no padding.
  return Boolean(PIN_ROUNDS[a[0]]) && body > 0 && (a[0] === 2 || body % PIN_BLOCK === 0);
}

// {ok: true, secret} or {ok: false, error: "link" | "pin"}.
// "pin": AES-GCM refused the key. GCM cannot tell a wrong PIN from a changed link.
async function decryptSecret(token, pinText, subtle = globalThis.crypto && globalThis.crypto.subtle) {
  if (!pinTokenOk(token) || !subtle) return { ok: false, error: "link" };
  const pin = normalizePin(pinText);
  if (!pin) return { ok: false, error: "pin" };
  const a = tokenBytes(token);
  const version = a[0];
  let plain;
  try {
    const base = await subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, [
      "deriveKey",
    ]);
    const key = await subtle.deriveKey(
      { name: "PBKDF2", salt: a.slice(1, 17), iterations: PIN_ROUNDS[version], hash: "SHA-256" },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );
    plain = await subtle.decrypt(
      { name: "AES-GCM", iv: a.slice(17, PIN_HEADER), additionalData: a.slice(0, 1) },
      key,
      a.slice(PIN_HEADER)
    );
  } catch (e) {
    return { ok: false, error: "pin" };
  }
  // Remove the 0-byte padding.
  let bytes = new Uint8Array(plain);
  let end = bytes.length;
  while (end > 0 && bytes[end - 1] === 0) end--;
  bytes = bytes.slice(0, end);
  const secret = parsePayload(bytes);
  return secret ? { ok: true, secret } : { ok: false, error: "link" };
}

// ---------- Wish lists (API) ----------
// API: private repo amigo-secreto-api. The API gets SHA-256 of the link token, never the token, the PIN
// or the names. This page finds the friend's wishes by SHA-256(drawId + "\n" + normName(friend)).
// Same address in ../src/config.js and in the CSP connect-src of ../index.html and index.html.
const API_URL = "https://amigo-api.carrascomori-ginoluis.workers.dev";
const MAX_WISH = 80;
// Best effort only. Same rule as hasUrl() in worker.js of amigo-secreto-api.
const URL_RE = /(https?:|:\/\/|www\.|[a-z0-9-]+\.(com|net|org|pe|io|co|me|ly|app|shop|store|info|biz|xyz|link|site|online|es|ar|mx|cl|us|uk|de)\b)/i;
const API_UNSAFE = /[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

function hasUrl(text) {
  return URL_RE.test(String(text || ""));
}

// Same as normName() in worker.js of amigo-secreto-api.
function normName(text) {
  return String(text || "").replace(API_UNSAFE, "").normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
}

function leftText(n) {
  return n === 1 ? "Te queda 1 letra" : "Te quedan " + n + " letras";
}

async function sha256Hex(text, subtle = globalThis.crypto && globalThis.crypto.subtle) {
  const buf = await subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function api(path, body) {
  try {
    const r = await fetch(API_URL + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await r.json().catch(() => ({}));
    return { ...data, status: r.status };
  } catch (e) {
    return { status: 0, error: "network" };
  }
}

if (typeof document !== "undefined") {
  // Saved theme of the Mapagino site, before the first paint.
  try {
    const savedTheme = localStorage.getItem("mapagino.theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      document.documentElement.dataset.theme = savedTheme;
    }
  } catch (e) {}

  document.addEventListener("DOMContentLoaded", () => {
    const $ = (id) => document.getElementById(id);
    const card = $("secret");
    const tag = $("secret-test");
    const line = $("secret-line");
    const name = $("secret-name");
    const note = $("secret-note");
    const button = $("secret-button");
    const form = $("secret-pin");
    const input = $("secret-pin-input");
    const pinButton = $("secret-pin-button");
    const error = $("secret-pin-error");
    window.addEventListener("hashchange", () => location.reload());
    const friendCard = $("friend");
    const friendHint = $("friend-hint");
    const friendTitle = $("friend-title");
    const friendList = $("friend-list");
    const friendEmpty = $("friend-empty");
    const mine = $("mine");
    const mineForm = $("mine-form");
    const mineMsg = $("mine-msg");
    const mineButton = $("mine-button");
    const wishInputs = [0, 1, 2].map((i) => $("wish-" + i));
    const wishLeft = [0, 1, 2].map((i) => $("wish-" + i + "-left"));
    const NO_LINKS = "Sin links, por favor. Describe el regalo con palabras.";
    // The friend's wishes show only while the friend's name shows.
    let friendReady = false;
    // null = unknown (draw not saved, or server error); true = the friend has a list; false = no list yet.
    let hasList = null;

    function invalid(lineText, nameText) {
      line.textContent = lineText || "Este link no está completo.";
      name.textContent = nameText || "Pide al organizador que te lo envíe otra vez.";
      name.classList.add("secret-name--small");
      button.hidden = true;
      form.hidden = true;
      note.hidden = true;
      card.dataset.step = "invalid";
    }

    let next = null;
    function step(kind, lineParts, nameText, buttonText, onNext) {
      card.dataset.step = kind;
      friendCard.hidden = !(friendReady && kind === "shown");
      friendHint.hidden = !(hasList !== null && kind === "done");
      line.textContent = "";
      lineParts.forEach((part) => {
        if (typeof part === "string") line.append(part);
        else {
          const b = document.createElement("b");
          b.textContent = part.b;
          line.append(b);
        }
      });
      name.textContent = nameText;
      name.classList.toggle("secret-name--small", kind !== "shown");
      button.textContent = buttonText;
      next = onNext;
    }
    button.addEventListener("click", () => {
      if (next) next();
      button.focus();
    });

    // greet -> reveal -> done, the same for #v= and #p= once the names are known.
    function start(secret, focus) {
      tag.hidden = !secret.test;
      form.hidden = true;
      button.hidden = false;
      note.hidden = false;
      // Saved on this device, per link: "shown" or "done" (the person tapped "Ocultar").
      const viewKey = "amigo.view." + (pinToken || location.hash);
      function save(value) {
        try {
          localStorage.setItem(viewKey, value);
        } catch (e) {}
      }
      function greet() {
        step("hidden", ["Hola, ", { b: secret.giver }], "Tu amistad secreta te espera", "Ver mi amistad secreta", reveal);
      }
      function reveal() {
        save("shown");
        step("shown", [{ b: secret.giver }, ", le regalas a:"], secret.receiver, "Ocultar", done);
      }
      function done() {
        save("done");
        step("done", ["Listo"], "Ya puedes cerrar esta página", "Ver otra vez", reveal);
      }
      let saved = null;
      try {
        saved = localStorage.getItem(viewKey);
      } catch (e) {}
      if (saved === "shown") reveal();
      else if (saved === "done") done();
      else greet();
      if (focus) button.focus();
      if (pinToken && !wishesOpened) {
        wishesOpened = true;
        openWishes(secret);
      }
    }

    // Only #p= links of a saved draw have wish lists. Not saved (404): nothing shows.
    let wishesOpened = false;
    async function openWishes(secret) {
      let tokenHash;
      try {
        tokenHash = await sha256Hex(pinToken);
      } catch (e) {
        return;
      }
      const r = await api("/wishes/read", { tokenHash });
      if (r.status === 404) return;
      friendTitle.textContent = "Deseos de " + secret.receiver;
      if (r.status !== 200) {
        friendEmpty.textContent = r.error === "app_limit"
          ? "La app llegó a su límite de uso. Vuelve más tarde para ver la lista de deseos y enviar la tuya."
          : "No se pudo cargar la lista de deseos. Recarga la página en un rato para verla y enviar la tuya.";
      } else {
        (Array.isArray(r.me) ? r.me : []).slice(0, 3).forEach((w, i) => {
          wishInputs[i].value = String(w || "");
        });
        const key = await sha256Hex(String(r.drawId) + "\n" + normName(secret.receiver));
        const list = r.all && Array.isArray(r.all[key]) ? r.all[key] : [];
        friendList.textContent = "";
        list.forEach((w) => {
          const li = document.createElement("li");
          li.textContent = String(w);
          friendList.append(li);
        });
        friendList.hidden = !list.length;
        hasList = list.length > 0;
        if (!hasList) {
          friendHint.textContent = "Tu amistad secreta todavía no tiene lista de deseos. Vuelve a entrar más tarde y recarga la página.";
        }
        friendEmpty.textContent = list.length
          ? "Vuelve a abrir este link más adelante: esa persona puede cambiar su lista."
          : "Aquí verás los deseos de " + secret.receiver + " cuando ponga su lista. Vuelve a abrir este link más tarde. " +
            "Si no aparece, pregunta a alguien que lo conozca, o regala algo que nazca de tu corazón. 💛";
      }
      friendReady = true;
      // First screen: tell the person that the button also shows the wish list.
      if (card.dataset.step === "hidden" && hasList !== null) {
        const bold = document.createElement("b");
        if (hasList) {
          bold.textContent = "lista de deseos";
          name.append(" con su ", bold);
        } else {
          bold.textContent = "sin lista de deseos";
          name.append(", todavía ", bold, ". Vuelve a entrar más tarde.");
        }
      }
      friendCard.hidden = card.dataset.step !== "shown";
      friendHint.hidden = hasList === null || card.dataset.step !== "done";
      // Not loaded: no form. Its empty boxes would replace the list that the person already sent.
      if (r.status !== 200) return;
      mine.hidden = false;
      wishInputs.forEach((input, i) => {
        const update = () => {
          wishLeft[i].textContent = leftText(MAX_WISH - input.value.length);
          if (hasUrl(input.value)) {
            input.setAttribute("aria-invalid", "true");
            mineMsg.textContent = NO_LINKS;
          } else {
            input.removeAttribute("aria-invalid");
            if (mineMsg.textContent === NO_LINKS && !wishInputs.some((x) => hasUrl(x.value))) mineMsg.textContent = "";
          }
        };
        input.addEventListener("input", update);
        update();
      });
      let sending = false;
      mineForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (sending) return;
        const wishes = wishInputs.map((x) => x.value.trim());
        const bad = wishInputs.find((x) => hasUrl(x.value));
        if (bad) {
          mineMsg.textContent = NO_LINKS;
          bad.focus();
          return;
        }
        if (!wishes.some(Boolean)) {
          mineMsg.textContent = "Escribe al menos un deseo.";
          wishInputs[0].focus();
          return;
        }
        sending = true;
        mineButton.setAttribute("aria-disabled", "true");
        mineButton.textContent = "Enviando…";
        mineMsg.textContent = "";
        const res = await api("/wishes/save", { tokenHash, wishes });
        sending = false;
        mineButton.removeAttribute("aria-disabled");
        mineButton.textContent = "Enviar mi lista";
        if (res.ok) mineMsg.textContent = "✓ Lista enviada. Puedes cambiarla cuando quieras.";
        else if (res.error === "url") mineMsg.textContent = NO_LINKS;
        else if (res.error === "slow_down") mineMsg.textContent = "Demasiados envíos. Espera un rato.";
        else if (res.error === "app_limit") mineMsg.textContent = "La app llegó a su límite de uso. Intenta más tarde.";
        else if (res.error === "expired") mineMsg.textContent = "Las listas de esta temporada ya cerraron.";
        else mineMsg.textContent = "No se pudo enviar. Revisa tu conexión e intenta otra vez.";
      });
    }

    const pinToken = pinTokenFromHash(location.hash);
    if (!pinToken) {
      const old = decodeSecret(tokenFromHash(location.hash));
      if (old) start(old, false);
      else invalid();
      return;
    }
    if (!pinTokenOk(pinToken)) {
      invalid();
      return;
    }
    if (!(globalThis.crypto && crypto.subtle)) {
      invalid("Este navegador no puede abrir el link.", "Ábrelo con Chrome, Safari o Firefox actualizado.");
      return;
    }

    // Nothing is saved: not the PIN, not the names.
    card.dataset.step = "pin";
    button.hidden = true;
    note.hidden = true;
    function askPin() {
      form.hidden = false;
      line.textContent = "Este link tiene PIN.";
      name.textContent = "Escribe el PIN del segundo mensaje de WhatsApp.";
    }
    let busy = false;
    function wrong(text) {
      // Clear first, so the same message is read again by screen readers.
      error.textContent = "";
      setTimeout(() => {
        error.textContent = text;
      }, 50);
      input.setAttribute("aria-invalid", "true");
      input.focus();
      input.select();
    }
    input.addEventListener("input", () => input.removeAttribute("aria-invalid"));
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (busy) return;
      if (!normalizePin(input.value)) {
        wrong("El PIN tiene 6 letras y números (sin 0, O, 1, I ni L). Revísalo.");
        return;
      }
      // Key derivation takes about a second on a phone. Keep the focus on the input.
      busy = true;
      form.setAttribute("aria-busy", "true");
      input.readOnly = true;
      pinButton.setAttribute("aria-disabled", "true");
      pinButton.textContent = "Abriendo…";
      error.textContent = "";
      const result = await decryptSecret(pinToken, input.value);
      busy = false;
      form.removeAttribute("aria-busy");
      input.readOnly = false;
      pinButton.removeAttribute("aria-disabled");
      pinButton.textContent = "Abrir";
      if (result.ok) {
        input.value = "";
        input.removeAttribute("aria-invalid");
        start(result.secret, true);
      } else if (result.error === "link") {
        invalid();
      } else {
        wrong("El PIN no es correcto. Revisa el segundo mensaje. Si sigue igual, pide el PIN otra vez.");
      }
    });

    // The PIN is in the link: open it without asking. If it fails, ask for the PIN.
    const hashPin = pinFromHash(location.hash);
    if (hashPin) {
      form.hidden = true;
      line.textContent = "Abriendo tu link…";
      name.textContent = "";
      decryptSecret(pinToken, hashPin).then((result) => {
        if (result.ok) start(result.secret, true);
        else if (result.error === "link") invalid();
        else {
          askPin();
          wrong("El PIN del link no es correcto. Pide el link otra vez.");
        }
      });
    } else {
      askPin();
    }
  });
}

// Christmas logo from 1 to 25 December (both included), by this device's date. Same rule as isXmas() in ../src/core/xmas.js.
if (typeof document !== "undefined") {
  const now = new Date();
  if (now.getMonth() === 11 && now.getDate() <= 25) {
    document.addEventListener("DOMContentLoaded", () => {
      document.querySelectorAll("img[data-xmas]").forEach((img) => {
        img.src = img.dataset.xmas;
      });
    });
  }
}

if (typeof module !== "undefined") {
  module.exports = {
    decodeSecret,
    tokenFromHash,
    pinTokenFromHash,
    pinFromHash,
    normalizePin,
    pinTokenOk,
    decryptSecret,
    parsePayload,
    hasUrl,
    normName,
    leftText,
    sha256Hex,
  };
}
