import { ChristmasTree3D } from "./tree3d.js";

const IDENTITY_STORAGE_KEY = "hmq_noel_identities_v1";
const TICKER_STORAGE_KEY = "hmq_noel_ticker_v2";
const MAX_TICKER_ITEMS = 18;
const EMPTY_TICKER_MESSAGE =
  "🎄 Chưa có hộp quà nào được mở — hãy chọn một hộp quà trên cây thông nhé!";

const VALID_RELATIONSHIPS = new Set(["ban_than", "nguoi_than", "ban_be", "nguoi_quen"]);
const VALID_FAMILY_ROLES = new Set(["bo", "me", "ho_hang"]);

const state = {
  name: "",
  gender: null,
  relationship: null,
  familyRole: null,
  hasEntered: false,
  isIdentityLocked: false,
  wishesData: null,
  seenByBucket: new Map(),
  lastWishIndexByBucket: new Map(),
  activeGiftId: null,
  pendingGiftId: null,
  pendingOpenWish: false,
  tree: null
};

const audio = new window.ChristmasAudio();

const dom = {
  body: document.body,
  sceneContainer: document.getElementById("scene-container"),
  wishTicker: document.getElementById("wish-ticker"),
  wishTickerTrack: document.getElementById("wish-ticker-track"),
  topBar: document.getElementById("top-bar"),
  brandHomeLink: document.getElementById("brand-home-link"),
  identityPill: document.getElementById("identity-pill"),
  identityPillText: document.getElementById("identity-pill-text"),

  hero: document.getElementById("hero"),
  scrollToTreeBtn: document.getElementById("scroll-to-tree"),
  scrollCueBtn: document.getElementById("scroll-cue"),
  treeStage: document.getElementById("tree-stage"),
  stageGreeting: document.getElementById("stage-greeting"),
  backToSkyBtn: document.getElementById("back-to-sky-btn"),
  treeFallback: document.getElementById("tree-fallback"),
  fallbackWishBtn: document.getElementById("fallback-wish-btn"),

  nameModal: document.getElementById("name-modal"),
  nameForm: document.getElementById("name-form"),
  guestNameInput: document.getElementById("guest-name"),
  enterSiteBtn: document.getElementById("enter-site-btn"),

  introModal: document.getElementById("intro-modal"),
  introModalClose: document.getElementById("intro-modal-close"),
  identityForm: document.getElementById("identity-form"),
  familySubGroup: document.getElementById("family-sub-group"),
  formStatus: document.getElementById("form-status"),
  unlockBtn: document.getElementById("unlock-btn"),
  genderBtns: Array.from(document.querySelectorAll("[data-gender]")),
  relationBtns: Array.from(document.querySelectorAll("[data-relationship]")),
  familyRoleBtns: Array.from(document.querySelectorAll("[data-family-role]")),

  wishModal: document.getElementById("wish-modal"),
  wishModalCard: document.getElementById("wish-modal-card"),
  wishModalClose: document.getElementById("wish-modal-close"),
  wishModalDone: document.getElementById("wish-modal-done"),
  wishBadge: document.getElementById("wish-badge"),
  wishCounter: document.getElementById("wish-counter"),
  wishModalTitle: document.getElementById("wish-modal-title"),
  wishText: document.getElementById("wish-text"),
  wishSignature: document.getElementById("wish-signature"),

  audioToggle: document.getElementById("audio-toggle")
};

function cleanDisplayName(raw) {
  return String(raw || "").trim().replace(/\s+/g, " ");
}

function normalizeName(raw) {
  return cleanDisplayName(raw).toLowerCase();
}

function getWishKey(relationship, familyRole) {
  if (relationship === "nguoi_than" && familyRole) {
    return `nguoi_than_${familyRole}`;
  }
  return relationship;
}

function isValidSavedIdentity(record) {
  if (!record || typeof record !== "object") return false;
  if (record.gender !== "nam" && record.gender !== "nu") return false;
  if (!VALID_RELATIONSHIPS.has(record.relationship)) return false;
  if (record.relationship === "nguoi_than" && !VALID_FAMILY_ROLES.has(record.familyRole)) {
    return false;
  }
  return true;
}

function readStorageJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorageJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function loadIdentityRecord(name) {
  const registry = readStorageJson(IDENTITY_STORAGE_KEY, {});
  const record = registry?.[normalizeName(name)];
  return isValidSavedIdentity(record) ? record : null;
}

function saveIdentityRecord(record) {
  const registry = readStorageJson(IDENTITY_STORAGE_KEY, {});
  const next = registry && typeof registry === "object" ? { ...registry } : {};
  next[normalizeName(record.name)] = record;
  writeStorageJson(IDENTITY_STORAGE_KEY, next);
}

function loadTickerItems() {
  const stored = readStorageJson(TICKER_STORAGE_KEY, null);
  if (Array.isArray(stored)) {
    return stored.filter((item) => typeof item === "string" && item.trim().length > 0);
  }
  return [];
}

function renderTicker(items) {
  if (!dom.wishTickerTrack || !dom.wishTicker) return;
  dom.wishTickerTrack.textContent = "";

  if (items.length === 0) {
    dom.wishTicker.classList.add("is-empty");
    const span = document.createElement("span");
    span.className = "wish-ticker__item";
    span.textContent = EMPTY_TICKER_MESSAGE;
    dom.wishTickerTrack.appendChild(span);
    return;
  }

  dom.wishTicker.classList.remove("is-empty");
  // Repeat short lists so the first real gift opening still scrolls smoothly across wide screens
  const loopItems =
    items.length < 4 ? Array.from({ length: Math.ceil(4 / items.length) }, () => items).flat() : items;

  // Duplicate groups once so CSS translate3d(-50%) loops seamlessly
  for (let copy = 0; copy < 2; copy += 1) {
    const group = document.createElement("div");
    group.className = "wish-ticker__group";
    if (copy === 1) {
      group.setAttribute("aria-hidden", "true");
    }

    loopItems.forEach((text) => {
      const span = document.createElement("span");
      span.className = "wish-ticker__item";
      span.textContent = text;
      group.appendChild(span);
    });

    dom.wishTickerTrack.appendChild(group);
  }

  dom.wishTickerTrack.style.setProperty("--ticker-duration", `${Math.max(24, loopItems.length * 6)}s`);
}

function recordTickerOpen(name, relLabel) {
  const entry = `🎄 ${name} (${relLabel}) vừa mở một hộp quà trên cây thông...`;
  const current = loadTickerItems();
  const next = [entry, ...current].slice(0, MAX_TICKER_ITEMS);
  writeStorageJson(TICKER_STORAGE_KEY, next);
  renderTicker(next);
}

async function loadWishes() {
  try {
    const response = await fetch("./wishes.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    state.wishesData = await response.json();
  } catch (error) {
    dom.wishText.textContent =
      "Không tải được dữ liệu lời chúc (wishes.json). Hãy mở trang qua local server hoặc host tĩnh thay vì file://.";
    dom.wishCounter.textContent = "-- / --";
    console.error("Failed to load wishes.json:", error);
  }
}

function updateAudioButton(isSoundOn) {
  dom.audioToggle.setAttribute("aria-pressed", String(isSoundOn));
  dom.audioToggle.setAttribute(
    "aria-label",
    isSoundOn ? "Tắt âm thanh Giáng Sinh" : "Bật âm thanh Giáng Sinh"
  );
}

function getRelationshipLabel(key) {
  if (state.wishesData?.relationships?.[key]) {
    return state.wishesData.relationships[key];
  }
  const fallbackLabels = {
    ban_than: "Bạn thân",
    nguoi_than: "Người thân",
    nguoi_than_bo: "Bố",
    nguoi_than_me: "Mẹ",
    nguoi_than_ho_hang: "Họ hàng",
    ban_be: "Bạn bè",
    nguoi_quen: "Người quen"
  };
  return fallbackLabels[key] || key;
}

function getEffectiveRelLabel(relationship, familyRole) {
  return getRelationshipLabel(getWishKey(relationship, familyRole));
}

function syncIdentityHeader() {
  if (!state.hasEntered) return;

  dom.identityPill.hidden = false;
  if (state.isIdentityLocked) {
    const relLabel = getEffectiveRelLabel(state.relationship, state.familyRole);
    dom.identityPillText.textContent = `${state.name} · ${relLabel}`;
    dom.stageGreeting.textContent = `Xin chào ${state.name} (${relLabel}). Xoay cây thông 360° và chọn một hộp quà bất kỳ để mở lời chúc của HMQ.`;
  } else {
    dom.identityPillText.textContent = state.name;
    dom.stageGreeting.textContent = `Xin chào ${state.name}. Xoay cây thông 360° và chạm vào một hộp quà để xác nhận danh tính và mở lời chúc của HMQ.`;
  }
}

function updateSelectionUI() {
  const isFamily = state.relationship === "nguoi_than";
  dom.familySubGroup.hidden = !isFamily;

  dom.genderBtns.forEach((btn) => {
    const g = btn.dataset.gender;
    btn.setAttribute("aria-pressed", String(g === state.gender));
    const lockedByParent =
      (isFamily && state.familyRole === "bo" && g !== "nam") ||
      (isFamily && state.familyRole === "me" && g !== "nu");
    btn.disabled = lockedByParent;
  });

  dom.relationBtns.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.relationship === state.relationship));
  });

  dom.familyRoleBtns.forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.familyRole === state.familyRole));
  });

  const ready = Boolean(
    state.gender &&
    state.relationship &&
    (!isFamily || state.familyRole)
  );

  dom.unlockBtn.disabled = !ready;
  dom.formStatus.classList.toggle("is-ready", ready);
  if (ready) {
    dom.formStatus.textContent = "Sẵn sàng rồi — bấm “Xác nhận & mở quà” để xem thiệp.";
  } else if (isFamily && !state.familyRole) {
    dom.formStatus.textContent = "Vui lòng chọn chi tiết người thân (Bố, Mẹ hoặc Họ hàng).";
  } else {
    dom.formStatus.textContent = "Vui lòng chọn đủ Giới tính và Mối quan hệ để mở quà.";
  }
}

function getCardThemeMeta(gender, relationship, familyRole, relLabel) {
  if (relationship === "ban_than") {
    return gender === "nam"
      ? { theme: "bestie-male", badge: "⚡ Bạn thân · Nam", title: "Quà Noel cho ông bạn chí cốt" }
      : { theme: "bestie-female", badge: "✨ Bạn thân · Nữ", title: "Gửi bạn thân một món quà nhỏ" };
  }
  if (relationship === "nguoi_than") {
    if (familyRole === "bo") {
      return { theme: "parents", badge: "❤️ Gia đình · Bố", title: "Kính chúc Bố Giáng Sinh an lành" };
    }
    if (familyRole === "me") {
      return { theme: "parents", badge: "❤️ Gia đình · Mẹ", title: "Thương chúc Mẹ Giáng Sinh ấm áp" };
    }
    return { theme: "family", badge: "🏮 Người thân · Họ hàng", title: "Lời chúc Giáng Sinh gửi gia đình" };
  }
  return { theme: "default", badge: `🎄 ${relLabel}`, title: "Một món quà nhỏ từ cây thông" };
}

function formatSignature(relationshipLabel) {
  return `HMQ chúc - “${relationshipLabel}” giáng sinh vui vẻ`;
}

function pickWishIndex(bucketKey, total) {
  let seen = state.seenByBucket.get(bucketKey);
  if (!seen || seen.size >= total) {
    seen = new Set();
    state.seenByBucket.set(bucketKey, seen);
  }

  const lastIdx = state.lastWishIndexByBucket.get(bucketKey);
  const candidates = [];
  for (let i = 0; i < total; i += 1) {
    if (!seen.has(i) && (total === 1 || i !== lastIdx)) {
      candidates.push(i);
    }
  }

  const pool = candidates.length > 0 ? candidates : [0];
  const picked = pool[Math.floor(Math.random() * pool.length)];
  seen.add(picked);
  state.lastWishIndexByBucket.set(bucketKey, picked);
  return picked;
}

function populateWishModal() {
  if (!state.gender || !state.relationship) return;
  const wishKey = getWishKey(state.relationship, state.familyRole);
  const relLabel = getRelationshipLabel(wishKey);
  const themeMeta = getCardThemeMeta(state.gender, state.relationship, state.familyRole, relLabel);

  dom.wishModalCard.dataset.cardTheme = themeMeta.theme;
  dom.wishBadge.textContent = themeMeta.badge;
  dom.wishModalTitle.textContent = themeMeta.title;
  dom.wishSignature.textContent = formatSignature(relLabel);

  const list = state.wishesData?.wishes?.[state.gender]?.[wishKey];
  if (!Array.isArray(list) || list.length === 0) {
    dom.wishCounter.textContent = "-- / --";
    return;
  }

  const bucketKey = `${state.gender}:${wishKey}`;
  const idx = pickWishIndex(bucketKey, list.length);
  dom.wishCounter.textContent = `${String(idx + 1).padStart(2, "0")} / ${String(list.length).padStart(2, "0")}`;
  dom.wishText.textContent = list[idx];
}

function setModalOpen(modalEl, open) {
  modalEl.classList.toggle("is-open", open);
  modalEl.setAttribute("aria-hidden", String(!open));
  dom.body.classList.toggle("modal-open", Boolean(document.querySelector(".modal-backdrop.is-open")));
}

function openNameModal() {
  setModalOpen(dom.nameModal, true);
  dom.guestNameInput.focus();
}

function closeNameModal() {
  setModalOpen(dom.nameModal, false);
}

function handleNameSubmit(event) {
  event.preventDefault();
  const displayName = cleanDisplayName(dom.guestNameInput.value);
  if (!displayName) return;

  state.name = displayName;
  state.hasEntered = true;

  if (audio.unlock()) {
    audio.playUnlock();
    updateAudioButton(!audio.isMuted);
  }

  const saved = loadIdentityRecord(displayName);
  if (saved) {
    state.gender = saved.gender;
    state.relationship = saved.relationship;
    state.familyRole = saved.familyRole || null;
    state.isIdentityLocked = true;
  } else {
    state.gender = null;
    state.relationship = null;
    state.familyRole = null;
    state.isIdentityLocked = false;
  }

  syncIdentityHeader();
  closeNameModal();
}

function openIntroModal() {
  updateSelectionUI();
  setModalOpen(dom.introModal, true);
  const focusTarget = dom.genderBtns.find((b) => !b.disabled) || dom.genderBtns[0];
  focusTarget?.focus();
}

function closeIntroModal() {
  setModalOpen(dom.introModal, false);
}

function cancelIntroModal() {
  audio.playClick();
  closeIntroModal();
  if (state.pendingGiftId !== null && state.tree) {
    state.tree.respawnGift(state.pendingGiftId);
  }
  state.pendingGiftId = null;
  state.pendingOpenWish = false;
}

function handleIdentityConfirm(event) {
  event.preventDefault();
  if (!state.hasEntered || !state.gender || !state.relationship) return;
  if (state.relationship === "nguoi_than" && !state.familyRole) return;

  saveIdentityRecord({
    name: state.name,
    gender: state.gender,
    relationship: state.relationship,
    familyRole: state.familyRole
  });

  state.isIdentityLocked = true;
  syncIdentityHeader();
  closeIntroModal();

  if (state.pendingOpenWish) {
    const giftId = state.pendingGiftId;
    state.pendingGiftId = null;
    state.pendingOpenWish = false;
    audio.playGiftOpen();
    openWishModal(giftId);
  }
}

function openWishModal(giftId = null) {
  if (!state.hasEntered) {
    openNameModal();
    return;
  }
  if (!state.isIdentityLocked) {
    state.pendingGiftId = giftId;
    state.pendingOpenWish = true;
    openIntroModal();
    return;
  }

  state.activeGiftId = giftId;
  populateWishModal();
  recordTickerOpen(state.name, getEffectiveRelLabel(state.relationship, state.familyRole));
  setModalOpen(dom.wishModal, true);
  dom.wishModalDone.focus();
}

function closeWishModal() {
  if (!dom.wishModal.classList.contains("is-open")) return;

  audio.playClick();
  setModalOpen(dom.wishModal, false);

  const giftToRespawn = state.activeGiftId;
  state.activeGiftId = null;

  if (giftToRespawn !== null && state.tree) {
    window.setTimeout(() => {
      state.tree.respawnGift(giftToRespawn);
    }, 3500);
  }
}

function handleGiftOpen(giftId) {
  if (!state.hasEntered) {
    openNameModal();
    return;
  }
  if (!state.isIdentityLocked) {
    state.pendingGiftId = giftId;
    state.pendingOpenWish = true;
    window.setTimeout(() => {
      openIntroModal();
    }, 180);
    return;
  }

  audio.playGiftOpen();
  window.setTimeout(() => {
    openWishModal(giftId);
  }, 220);
}

function scrollToStage() {
  audio.playClick();
  dom.treeStage.scrollIntoView({ behavior: "smooth", block: "start" });
}

function scrollToSky(event) {
  if (event) event.preventDefault();
  audio.playClick();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setupScrollEffects() {
  let ticking = false;

  const syncScroll = () => {
    ticking = false;
    const scrollY = window.scrollY;
    const viewportH = Math.max(window.innerHeight, 1);
    const progress = Math.min(1, Math.max(0, scrollY / viewportH));

    dom.topBar.classList.toggle("is-scrolled", scrollY > 24);
    dom.hero.classList.toggle("is-passed", progress > 0.35);
    dom.treeStage.classList.toggle("is-visible", progress > 0.48);

    if (state.tree) {
      state.tree.setScrollProgress(progress);
    }
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(syncScroll);
    }
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  syncScroll();
}

function setupPointerSheen() {
  if (!window.matchMedia("(hover: hover)").matches) return;
  document.querySelectorAll(".modal-card.glass-panel, .tree-fallback.glass-panel").forEach((panel) => {
    let pending = false;
    let lastX = 0;
    let lastY = 0;

    panel.addEventListener("pointermove", (e) => {
      lastX = e.clientX;
      lastY = e.clientY;
      if (pending) return;
      pending = true;
      window.requestAnimationFrame(() => {
        pending = false;
        const box = panel.getBoundingClientRect();
        if (!box.width || !box.height) return;
        const x = ((lastX - box.left) / box.width) * 100;
        const y = ((lastY - box.top) / box.height) * 100;
        panel.style.setProperty("--mx", `${x.toFixed(1)}%`);
        panel.style.setProperty("--my", `${y.toFixed(1)}%`);
      });
    }, { passive: true });
  });
}

function setupFocusTrap(modalEl, canEscapeClose, onEscape) {
  modalEl.addEventListener("keydown", (e) => {
    if (!modalEl.classList.contains("is-open")) return;

    if (e.key === "Escape") {
      if (canEscapeClose()) {
        e.preventDefault();
        onEscape();
      }
      return;
    }

    if (e.key !== "Tab") return;

    const focusable = Array.from(
      modalEl.querySelectorAll("button:not(:disabled), [href], input:not(:disabled)")
    );
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
}

function initTree3D() {
  if (!dom.sceneContainer) return;
  try {
    state.tree = new ChristmasTree3D(dom.sceneContainer, {
      onGiftOpen: handleGiftOpen,
      stageEl: dom.treeStage
    });
  } catch (error) {
    console.error("Failed to initialize 3D scene:", error);
    dom.treeFallback.hidden = false;
  }
}

function bindEvents() {
  dom.guestNameInput.addEventListener("input", () => {
    dom.enterSiteBtn.disabled = cleanDisplayName(dom.guestNameInput.value).length === 0;
  });

  dom.nameForm.addEventListener("submit", handleNameSubmit);

  dom.genderBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      state.gender = btn.dataset.gender;
      audio.playClick();
      updateSelectionUI();
    });
  });

  dom.relationBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.relationship = btn.dataset.relationship;
      if (state.relationship !== "nguoi_than") {
        state.familyRole = null;
      }
      audio.playClick();
      updateSelectionUI();
    });
  });

  dom.familyRoleBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const role = btn.dataset.familyRole;
      state.familyRole = role;
      if (role === "bo") {
        state.gender = "nam";
      } else if (role === "me") {
        state.gender = "nu";
      }
      audio.playClick();
      updateSelectionUI();
    });
  });

  dom.identityForm.addEventListener("submit", handleIdentityConfirm);
  dom.introModalClose.addEventListener("click", cancelIntroModal);
  dom.introModal.addEventListener("click", (e) => {
    if (e.target === dom.introModal) {
      cancelIntroModal();
    }
  });

  dom.scrollToTreeBtn.addEventListener("click", scrollToStage);
  dom.scrollCueBtn.addEventListener("click", scrollToStage);
  dom.backToSkyBtn.addEventListener("click", scrollToSky);
  dom.brandHomeLink.addEventListener("click", scrollToSky);

  dom.wishModalClose.addEventListener("click", closeWishModal);
  dom.wishModalDone.addEventListener("click", closeWishModal);
  dom.wishModal.addEventListener("click", (e) => {
    if (e.target === dom.wishModal) {
      closeWishModal();
    }
  });

  dom.fallbackWishBtn.addEventListener("click", () => {
    if (!state.isIdentityLocked) {
      state.pendingGiftId = null;
      state.pendingOpenWish = true;
      audio.playClick();
      openIntroModal();
      return;
    }
    audio.playGiftOpen();
    openWishModal(null);
  });

  dom.audioToggle.addEventListener("click", () => {
    const isNowOn = audio.toggleMute();
    updateAudioButton(isNowOn);
    if (isNowOn) {
      audio.playClick();
    }
  });
}

// Initialize
renderTicker(loadTickerItems());
updateSelectionUI();
updateAudioButton(false);
bindEvents();
setupFocusTrap(dom.nameModal, () => false, () => {});
setupFocusTrap(dom.introModal, () => true, cancelIntroModal);
setupFocusTrap(dom.wishModal, () => true, closeWishModal);
initTree3D();
setupScrollEffects();
setupPointerSheen();
loadWishes();
openNameModal();
