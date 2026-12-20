/**
 * FlipPlay Demo Frontend (Modul 6)
 * - JS murni (tanpa framework)
 * - Base URL API terpusat via window.APP_CONFIG
 * - Token JWT disimpan di localStorage
 */
(() => {
  "use strict";

  const CONFIG = window.APP_CONFIG || {};
  const API_BASE_URL = String(CONFIG.API_BASE_URL || window.location.origin + "/api").replace(/\/$/, "");
  const TOKEN_KEY = "flipplay_token";
  const USER_KEY = "flipplay_user";

  const $ = (id) => document.getElementById(id);
  const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const mediaList = $("mediaList");
  const mediaStatus = $("mediaStatus");
  const globalMessage = $("globalMessage");
  const creatorSection = $("creator-studio");
  const creatorNavLink = $("creatorNavLink");
  const sessionInfo = $("sessionInfo");
  const sessionPillText = $("sessionPillText");
  const sessionDot = $("sessionDot");
  const navbar = $("navbar");

  const GENRES_URL = "./genres.json";
  const OTHER_GENRE_VALUE = "__other__";
  let genresByType = {};

  function setText(el, text) {
    if (el) el.textContent = text;
  }

  function showGlobalMessage(text, type = "success") {
    globalMessage.className = `message ${type}`;
    setText(globalMessage, text);
  }

  function clearGlobalMessage() {
    globalMessage.className = "message hidden";
    setText(globalMessage, "");
  }

  function setStatus(el, text, type = "") {
    el.className = `status ${type}`.trim();
    setText(el, text);
  }

  function setBusy(button, busy, busyText, idleText) {
    button.disabled = busy;
    setText(button, busy ? busyText : idleText);
  }

  function clearFieldErrors(prefix) {
    qsa(`[data-error-for^="${prefix}."]`).forEach((el) => setText(el, ""));
  }

  function showFieldErrors(prefix, errors) {
    clearFieldErrors(prefix);
    if (!errors || typeof errors !== "object") return;
    Object.entries(errors).forEach(([field, messages]) => {
      const el = document.querySelector(`[data-error-for="${prefix}.${field}"]`);
      if (el) {
        const msg = Array.isArray(messages) ? messages.join(" ") : String(messages);
        setText(el, msg);
      }
    });
  }

  function escapeText(value) {
    return String(value ?? "");
  }

  // ---------- Genre (dropdown + custom) ----------
  function getGenreSelect() {
    return $("mediaGenre");
  }

  function getGenreCustomWrap() {
    return $("mediaGenreCustomWrap");
  }

  function getGenreCustomInput() {
    return $("mediaGenreCustom");
  }

  function setGenreOptions(type) {
    const select = getGenreSelect();
    const previous = select.value;
    select.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = type ? "Pilih genre" : "Pilih jenis dulu";
    select.appendChild(placeholder);

    const list = Array.isArray(genresByType[type]) ? genresByType[type] : [];
    list.forEach((genre) => {
      const opt = document.createElement("option");
      opt.value = genre;
      opt.textContent = genre;
      select.appendChild(opt);
    });

    const other = document.createElement("option");
    other.value = OTHER_GENRE_VALUE;
    other.textContent = "Lainnya (isi sendiri)";
    select.appendChild(other);

    if (previous && Array.from(select.options).some((o) => o.value === previous)) {
      select.value = previous;
    }
  }

  function syncGenreCustomInput() {
    const isOther = getGenreSelect().value === OTHER_GENRE_VALUE;
    getGenreCustomWrap().classList.toggle("hidden", !isOther);
    getGenreCustomInput().required = isOther;
    if (!isOther) {
      getGenreCustomInput().value = "";
    }
  }

  function resetGenreField() {
    const type = $("mediaType").value;
    setGenreOptions(type);
    getGenreSelect().value = "";
    syncGenreCustomInput();
  }

  function getSelectedGenre() {
    const selected = getGenreSelect().value;
    if (selected === OTHER_GENRE_VALUE) {
      return getGenreCustomInput().value.trim();
    }
    return selected;
  }

  async function loadGenres() {
    try {
      const response = await fetch(GENRES_URL, { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (data && typeof data === "object" && !Array.isArray(data)) {
        genresByType = data;
      }
    } catch {
      genresByType = {};
      showGlobalMessage("Daftar genre gagal dimuat. Kamu masih bisa memilih 'Lainnya (isi sendiri)'.", "error");
    } finally {
      resetGenreField();
    }
  }

  // ---------- Session ----------
  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function getStoredUser() {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function saveSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function isCreatorLoggedIn() {
    const user = getStoredUser();
    return Boolean(getToken() && user && user.role === "creator");
  }

  function renderSession() {
    const user = getStoredUser();
    const token = getToken();
    const loggedIn = Boolean(user && token);

    if (loggedIn) {
      const roleLabel = user.role === "creator" ? "Creator" : "User";
      setText(sessionPillText, `${roleLabel}: ${escapeText(user.name)}`);
      setText(sessionInfo, `Login sebagai ${escapeText(user.name)} (${escapeText(user.role)})`);
      sessionDot.className = `session-dot ${user.role === "creator" ? "is-creator" : "is-user"}`;
      $("btnLogout").disabled = false;
    } else {
      setText(sessionPillText, "Belum login");
      setText(sessionInfo, "Belum login.");
      sessionDot.className = "session-dot";
      $("btnLogout").disabled = false;
    }

    const creatorMode = isCreatorLoggedIn();
    creatorSection.classList.toggle("hidden", !creatorMode);
    creatorNavLink.classList.toggle("hidden", !creatorMode);
  }

  // ---------- API ----------
  async function apiFetch(path, options = {}) {
    const { method = "GET", body = undefined, auth = false, headers = {} } = options;
    const finalHeaders = { Accept: "application/json", ...headers };
    const token = getToken();

    if (auth && token) {
      finalHeaders.Authorization = `Bearer ${token}`;
    }

    const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
    if (body !== undefined && !isFormData && !finalHeaders["Content-Type"]) {
      finalHeaders["Content-Type"] = "application/json";
    }

    let response;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, { method, headers: finalHeaders, body });
    } catch (err) {
      return {
        ok: false,
        status: 0,
        data: { message: "Gagal menghubungi server. Pastikan backend berjalan dan CORS sesuai." },
        networkError: err,
      };
    }

    let data = null;
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      try {
        data = await response.json();
      } catch {
        data = null;
      }
    } else {
      const text = await response.text();
      data = text ? { message: text } : null;
    }

    return { ok: response.ok, status: response.status, data };
  }

  function extractUser(payload) {
    if (!payload) return null;
    if (payload.user) return payload.user;
    if (payload.data && payload.data.id && payload.data.email) return payload.data;
    if (payload.id && payload.email) return payload;
    return null;
  }

  function normalizeMediaList(payload) {
    if (!payload) return [];
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload.data)) return payload.data;
    return [];
  }

  function handleAuthFailure(result) {
    if (result.status === 401 && getToken()) {
      clearSession();
      renderSession();
      loadMedia();
    }
  }

  // ---------- UI rendering ----------
  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function renderMedia(items) {
    mediaList.replaceChildren();
    const creatorMode = isCreatorLoggedIn();

    if (!items.length) {
      const empty = createEl(
        "div",
        "empty-state",
        creatorMode
          ? "Belum ada media. Tambahkan media pertama lewat form Creator Studio."
          : "Belum ada media untuk ditampilkan."
      );
      mediaList.appendChild(empty);
      return;
    }

    items.forEach((item) => {
      const card = createEl("article", "media-card");

      if (item.image_url) {
        const img = document.createElement("img");
        img.className = "media-cover";
        img.src = item.image_url;
        img.alt = `Cover ${escapeText(item.title || "media")}`;
        img.loading = "lazy";
        card.appendChild(img);
      } else {
        const placeholder = createEl("div", "media-cover placeholder", "Belum ada cover");
        card.appendChild(placeholder);
      }

      const body = createEl("div", "media-body");
      body.appendChild(createEl("h3", "media-title", escapeText(item.title || "(tanpa judul)")));

      const metaParts = [item.type, item.genre, item.release_year].filter(Boolean).map(String);
      body.appendChild(createEl("p", "media-meta", metaParts.join(" · ") || "Detail belum lengkap"));

      if (item.description) {
        const fullDesc = String(item.description);
        const limit = 120;
        const desc = createEl("p", "media-desc");
        const textSpan = document.createElement("span");
        const isLong = fullDesc.length > limit;
        const shortDesc = isLong ? `${fullDesc.slice(0, limit).trimEnd()}...` : fullDesc;
        textSpan.textContent = shortDesc;
        desc.appendChild(textSpan);

        if (isLong) {
          const toggle = document.createElement("button");
          toggle.type = "button";
          toggle.className = "link-button";
          toggle.textContent = "Lihat selengkapnya";
          toggle.setAttribute("aria-expanded", "false");
          toggle.addEventListener("click", () => {
            const expanded = toggle.getAttribute("aria-expanded") === "true";
            toggle.setAttribute("aria-expanded", String(!expanded));
            textSpan.textContent = expanded ? shortDesc : fullDesc;
            toggle.textContent = expanded ? "Lihat selengkapnya" : "Sembunyikan";
          });
          desc.appendChild(document.createTextNode(" "));
          desc.appendChild(toggle);
        }

        body.appendChild(desc);
      }

      if (item.image_url) {
        const link = document.createElement("a");
        link.className = "media-link";
        link.href = item.image_url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Buka gambar";
        body.appendChild(link);
      }

      if (creatorMode) {
        const actions = createEl("div", "media-actions");
        const deleteBtn = createEl("button", "btn btn-danger btn-small", "Hapus");
        deleteBtn.type = "button";
        deleteBtn.addEventListener("click", () => handleDeleteMedia(item, deleteBtn));
        actions.appendChild(deleteBtn);
        body.appendChild(actions);
      }

      card.appendChild(body);
      mediaList.appendChild(card);
    });
  }

  async function loadMedia() {
    setStatus(mediaStatus, "Memuat katalog media...", "");
    $("btnRefreshMedia").disabled = true;

    const result = await apiFetch("/media", { method: "GET" });

    $("btnRefreshMedia").disabled = false;

    if (!result.ok) {
      const msg = (result.data && result.data.message) || "Gagal memuat katalog media.";
      setStatus(mediaStatus, `Gagal memuat (${result.status || "jaringan"}): ${msg}`, "error");
      renderMedia([]);
      return;
    }

    const items = normalizeMediaList(result.data);
    renderMedia(items);
    setStatus(mediaStatus, `${items.length} media ditampilkan.`, "success");
  }

  // ---------- Actions ----------
  async function handleLogin(event) {
    event.preventDefault();
    clearFieldErrors("login");
    clearGlobalMessage();

    const form = event.currentTarget;
    const submit = $("loginSubmit");
    const payload = {
      email: form.email.value.trim(),
      password: form.password.value,
    };

    setBusy(submit, true, "Memproses...", "Login");
    setStatus($("loginStatus"), "Mengirim permintaan login...", "");

    const result = await apiFetch("/login", { method: "POST", body: JSON.stringify(payload) });
    setBusy(submit, false, "Memproses...", "Login");

    if (!result.ok) {
      const msg = (result.data && result.data.message) || "Login gagal.";
      setStatus($("loginStatus"), `Login gagal (${result.status}): ${msg}`, "error");
      if (result.status === 422) showFieldErrors("login", result.data.errors);
      return;
    }

    const user = extractUser(result.data);
    const token = result.data && result.data.access_token;
    if (!token || !user) {
      setStatus($("loginStatus"), "Respons login tidak valid.", "error");
      return;
    }

    saveSession(token, user);
    renderSession();
    form.reset();
    clearFieldErrors("login");
    setStatus($("loginStatus"), "Login berhasil.", "success");
    showGlobalMessage(`Berhasil login sebagai ${user.name} (${user.role}).`, "success");
    await loadMedia();
  }

  async function handleRegister(event) {
    event.preventDefault();
    clearFieldErrors("register");
    clearGlobalMessage();

    const form = event.currentTarget;
    const submit = $("registerSubmit");
    const payload = {
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      password: form.password.value,
      password_confirmation: form.password_confirmation.value,
    };

    setBusy(submit, true, "Mendaftarkan...", "Daftar");
    setStatus($("registerStatus"), "Mengirim permintaan register...", "");

    const result = await apiFetch("/register", { method: "POST", body: JSON.stringify(payload) });
    setBusy(submit, false, "Mendaftarkan...", "Daftar");

    if (!result.ok) {
      const msg = (result.data && result.data.message) || "Register gagal.";
      setStatus($("registerStatus"), `Register gagal (${result.status}): ${msg}`, "error");
      if (result.status === 422) showFieldErrors("register", result.data.errors);
      return;
    }

    const user = extractUser(result.data);
    const token = result.data && result.data.access_token;
    if (!token || !user) {
      setStatus($("registerStatus"), "Respons register tidak valid.", "error");
      return;
    }

    saveSession(token, user);
    renderSession();
    form.reset();
    clearFieldErrors("register");
    setStatus($("registerStatus"), "Register berhasil. Kamu sudah login.", "success");
    showGlobalMessage(`Akun dibuat. Login sebagai ${user.name} (${user.role}).`, "success");
    await loadMedia();
  }

  async function handleLogout() {
    clearGlobalMessage();
    const token = getToken();
    const btn = $("btnLogout");

    if (!token) {
      clearSession();
      renderSession();
      await loadMedia();
      showGlobalMessage("Tidak ada token aktif. Status lokal sudah bersih.", "info");
      return;
    }

    setBusy(btn, true, "Logout...", "Logout");
    const result = await apiFetch("/logout", { method: "POST", auth: true });
    setBusy(btn, false, "Logout...", "Logout");

    clearSession();
    renderSession();
    await loadMedia();

    if (result.ok) {
      showGlobalMessage("Logout berhasil. Token dihapus dari server dan localStorage.", "success");
    } else {
      const msg = (result.data && result.data.message) || "Logout server gagal, token lokal tetap dibersihkan.";
      showGlobalMessage(`Sesi lokal dibersihkan. Respon server (${result.status || "jaringan"}): ${msg}`, "error");
    }
  }

  async function handleMe() {
    clearGlobalMessage();
    const btn = $("btnMe");
    setBusy(btn, true, "Mengecek...", "Cek /api/me");

    const result = await apiFetch("/me", { method: "GET", auth: true });
    setBusy(btn, false, "Mengecek...", "Cek /api/me");

    if (!result.ok) {
      const msg = (result.data && result.data.message) || "Request ditolak.";
      showGlobalMessage(`Akses /api/me ditolak (${result.status || "jaringan"}): ${msg}`, "error");
      handleAuthFailure(result);
      return;
    }

    const user = extractUser(result.data);
    if (user) {
      const token = getToken();
      if (token) saveSession(token, user);
      renderSession();
      await loadMedia();
      showGlobalMessage(`Akses /api/me berhasil. Login sebagai ${user.name} (${user.role}).`, "success");
      return;
    }

    showGlobalMessage("Akses /api/me berhasil, tetapi respons tidak dikenali.", "success");
  }

  async function handleCreateMedia(event) {
    event.preventDefault();
    clearFieldErrors("media");
    clearGlobalMessage();

    const form = event.currentTarget;
    const submit = $("createMediaSubmit");

    const genreValue = getSelectedGenre();
    if (!genreValue) {
      const isOther = getGenreSelect().value === OTHER_GENRE_VALUE;
      showFieldErrors("media", {
        genre: [isOther ? "Genre wajib diisi." : "Genre wajib dipilih."],
      });
      setStatus($("createMediaStatus"), "Periksa kembali input genre.", "error");
      return;
    }

    const fd = new FormData();
    fd.append("title", form.title.value.trim());
    fd.append("type", form.type.value);
    fd.append("genre", genreValue);
    if (form.release_year.value) fd.append("release_year", form.release_year.value);
    if (form.description.value.trim()) fd.append("description", form.description.value.trim());
    if (form.image.files && form.image.files[0]) {
      fd.append("image", form.image.files[0]);
    }

    setBusy(submit, true, "Mengunggah...", "Tambah media");
    setStatus($("createMediaStatus"), "Mengirim data ke Creator Studio...", "");

    const result = await apiFetch("/creator/studio/media", {
      method: "POST",
      body: fd,
      auth: true,
    });

    setBusy(submit, false, "Mengunggah...", "Tambah media");

    if (!result.ok) {
      const msg = (result.data && result.data.message) || "Gagal menambah media.";
      setStatus($("createMediaStatus"), `Gagal (${result.status}): ${msg}`, "error");
      if (result.status === 422) showFieldErrors("media", result.data.errors);
      if (result.status === 401 || result.status === 403) {
        showGlobalMessage(`Aksi Creator Studio ditolak (${result.status}): ${msg}`, "error");
        handleAuthFailure(result);
      }
      return;
    }

    form.reset();
    resetGenreField();
    clearFieldErrors("media");
    setStatus($("createMediaStatus"), "Media berhasil ditambahkan.", "success");
    showGlobalMessage("Media berhasil ditambahkan. Katalog diperbarui.", "success");
    await loadMedia();
  }

  async function handleDeleteMedia(item, button) {
    if (!isCreatorLoggedIn()) {
      showGlobalMessage("Hanya creator yang login yang bisa menghapus media.", "error");
      return;
    }

    const title = item.title || `ID ${item.id}`;
    const confirmed = window.confirm(`Hapus media "${title}"? Tindakan ini tidak bisa dibatalkan.`);
    if (!confirmed) return;

    clearGlobalMessage();
    setBusy(button, true, "Menghapus...", "Hapus");

    const result = await apiFetch(`/creator/studio/media/${item.id}`, {
      method: "DELETE",
      auth: true,
    });

    if (!result.ok) {
      setBusy(button, false, "Menghapus...", "Hapus");
      const msg = (result.data && result.data.message) || "Gagal menghapus media.";
      showGlobalMessage(`Gagal menghapus (${result.status || "jaringan"}): ${msg}`, "error");
      handleAuthFailure(result);
      return;
    }

    showGlobalMessage(`Media "${title}" berhasil dihapus.`, "success");
    await loadMedia();
  }

  // ---------- Tabs / nav ----------
  function initTabs() {
    const tabs = qsa(".tab");
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        tabs.forEach((t) => {
          t.classList.remove("active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");
        const target = tab.getAttribute("data-tab");
        qsa(".tab-panel").forEach((panel) => {
          panel.classList.toggle("hidden", panel.id !== target);
        });
      });
    });
  }

  function initNavbarScroll() {
    const onScroll = () => {
      navbar.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function bindEvents() {
    $("loginForm").addEventListener("submit", handleLogin);
    $("registerForm").addEventListener("submit", handleRegister);
    $("btnLogout").addEventListener("click", handleLogout);
    $("btnMe").addEventListener("click", handleMe);
    $("btnRefreshMedia").addEventListener("click", loadMedia);
    $("createMediaForm").addEventListener("submit", handleCreateMedia);
    $("mediaType").addEventListener("change", () => {
      setGenreOptions($("mediaType").value);
      getGenreSelect().value = "";
      syncGenreCustomInput();
      clearFieldErrors("media");
    });
    $("mediaGenre").addEventListener("change", () => {
      syncGenreCustomInput();
      clearFieldErrors("media");
    });
    $("fillCreatorDemo").addEventListener("click", () => {
      $("loginEmail").value = "creator@flipplay.test";
      $("loginPassword").value = "password";
      $("loginEmail").focus();
      showGlobalMessage("Akun demo creator diisi. Klik Login untuk masuk.", "info");
    });
  }

  function init() {
    setText($("baseUrlLabel"), API_BASE_URL);
    initTabs();
    initNavbarScroll();
    bindEvents();
    renderSession();
    resetGenreField();
    loadGenres();
    loadMedia();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
