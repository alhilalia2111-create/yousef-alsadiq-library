"use strict";

const FAVORITES_KEY = "yousef-alsadiq-library-favorites";
const elements = {
  cards: document.getElementById("cards"),
  search: document.getElementById("searchInput"),
  sort: document.getElementById("sortSelect"),
  resultCount: document.getElementById("resultCount"),
  toast: document.getElementById("toast")
};

let videos = [];
let currentFilter = "all";
let favorites = loadFavorites();

function loadFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
    return Array.isArray(stored) ? stored.filter(Number.isInteger) : [];
  } catch {
    return [];
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  } catch {
    notify("تعذر حفظ المفضلة على هذا الجهاز.");
  }
}

function notify(message) {
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => {
    elements.toast.hidden = true;
  }, 3000);
}

function updateStats() {
  document.getElementById("totalCount").textContent = String(videos.length);
  document.getElementById("tiktokCount").textContent =
    String(videos.filter(video => video.platform === "TikTok").length);
  document.getElementById("facebookCount").textContent =
    String(videos.filter(video => video.platform === "Facebook").length);
  document.getElementById("favoriteCount").textContent =
    String(videos.filter(video => favorites.includes(video.id)).length);
}

function makeVideoCard(video) {
  const card = document.createElement("article");
  card.className = "video-card";

  const top = document.createElement("div");
  top.className = "card-top";
  const number = document.createElement("span");
  number.className = "number";
  number.textContent = `رقم السجل: ${String(video.id).padStart(3, "0")}`;
  const platform = document.createElement("span");
  platform.className = `platform${video.platform === "Facebook" ? " facebook" : ""}`;
  platform.textContent = video.platform;
  top.append(number, platform);

  const title = document.createElement("h3");
  title.textContent = video.title;
  const description = document.createElement("p");
  description.className = "description";
  description.textContent = video.description || "لا يوجد وصف مضاف بعد.";

  const actions = document.createElement("div");
  actions.className = "card-actions";
  const play = document.createElement("button");
  play.className = "btn small";
  play.type = "button";
  play.dataset.action = "embed";
  play.dataset.id = String(video.id);
  play.setAttribute("aria-expanded", "false");
  play.setAttribute("aria-label", `تشغيل ${video.title} داخل الصفحة`);
  play.textContent = "▶ تشغيل هنا";

  const copy = document.createElement("button");
  copy.className = "btn outline small";
  copy.type = "button";
  copy.dataset.action = "copy";
  copy.dataset.id = String(video.id);
  copy.textContent = "نسخ الرابط";

  const favorite = document.createElement("button");
  favorite.className = "favorite";
  favorite.type = "button";
  favorite.dataset.action = "favorite";
  favorite.dataset.id = String(video.id);
  const saved = favorites.includes(video.id);
  favorite.setAttribute("aria-pressed", String(saved));
  favorite.setAttribute(
    "aria-label",
    `${saved ? "إزالة" : "إضافة"} ${video.title} ${saved ? "من" : "إلى"} المفضلة`
  );
  favorite.textContent = saved ? "★" : "☆";
  actions.append(play, copy, favorite);
  card.append(top, title, description, actions);
  return card;
}

function getPlayerUrl(video) {
  const source = new URL(video.url);
  if (video.platform === "TikTok" && source.hostname === "www.tiktok.com") {
    const match = source.pathname.match(/^\/@[\w.]+\/video\/(\d+)\/?$/);
    if (match) {
      return `https://www.tiktok.com/player/v1/${match[1]}?controls=1&autoplay=0`;
    }
  }
  if (video.platform === "Facebook" && source.hostname === "www.facebook.com" &&
      /^\/reel\/\d+\/?$/.test(source.pathname)) {
    const parameters = new URLSearchParams({
      href: source.href,
      show_text: "false",
      width: "500"
    });
    return `https://www.facebook.com/plugins/video.php?${parameters.toString()}`;
  }
  throw new Error("رابط المقطع غير صالح للتضمين.");
}

function makeVideoPlayer(video) {
  const player = document.createElement("div");
  player.className = `video-player ${video.platform.toLowerCase()}`;

  const frame = document.createElement("iframe");
  frame.src = getPlayerUrl(video);
  frame.title = `مشغل ${video.title} على ${video.platform}`;
  frame.loading = "lazy";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.allow = "autoplay; encrypted-media; picture-in-picture";
  frame.allowFullscreen = true;

  const fallback = document.createElement("a");
  fallback.className = "player-fallback";
  fallback.href = video.url;
  fallback.target = "_blank";
  fallback.rel = "noopener noreferrer";
  fallback.textContent = "إذا لم يعمل المشغل، افتح المقطع من مصدره";

  player.append(frame, fallback);
  return player;
}

function closeVideoPlayer(player) {
  const card = player.closest(".video-card");
  const button = card.querySelector('button[data-action="embed"]');
  player.remove();
  button.textContent = "▶ تشغيل هنا";
  button.setAttribute("aria-expanded", "false");
}

function render() {
  updateStats();
  const query = elements.search.value.trim().toLocaleLowerCase();
  const filtered = videos.filter(video => {
    const matchesText = `${video.title} ${video.description} ${video.platform}`
      .toLocaleLowerCase().includes(query);
    const matchesFilter = currentFilter === "all" ||
      (currentFilter === "favorites"
        ? favorites.includes(video.id)
        : video.platform === currentFilter);
    return matchesText && matchesFilter;
  });

  if (elements.sort.value === "desc") filtered.sort((left, right) => right.id - left.id);
  if (elements.sort.value === "title") {
    filtered.sort((left, right) => left.title.localeCompare(right.title, "ar"));
  }
  if (elements.sort.value === "asc") filtered.sort((left, right) => left.id - right.id);

  elements.cards.replaceChildren();
  elements.resultCount.textContent = `عرض ${filtered.length} من ${videos.length} تلاوة`;
  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "لا توجد نتائج مطابقة.";
    elements.cards.appendChild(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  filtered.forEach(video => fragment.appendChild(makeVideoCard(video)));
  elements.cards.appendChild(fragment);
}

async function copyLink(url) {
  try {
    await navigator.clipboard.writeText(url);
    notify("تم نسخ الرابط.");
  } catch {
    notify("تعذر نسخ الرابط تلقائياً؛ افتح المقطع لنسخه من مصدره.");
  }
}

async function loadVideos() {
  const response = await fetch(new URL("videos.json", document.baseURI));
  if (!response.ok) throw new Error("تعذر تحميل قائمة التلاوات.");
  const result = await response.json();
  if (!Array.isArray(result)) throw new Error("قائمة التلاوات غير صالحة.");

  videos = result;
  render();
}

document.getElementById("year").textContent = String(new Date().getFullYear());
elements.search.addEventListener("input", render);
elements.sort.addEventListener("change", render);
document.querySelector(".filters").addEventListener("click", event => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  currentFilter = button.dataset.filter;
  document.querySelectorAll("[data-filter]").forEach(filterButton => {
    filterButton.setAttribute("aria-pressed", String(filterButton === button));
  });
  render();
});
elements.cards.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const video = videos.find(item => item.id === Number(button.dataset.id));
  if (!video) return;
  if (button.dataset.action === "embed") {
    const card = button.closest(".video-card");
    const existingPlayer = card.querySelector(".video-player");
    if (existingPlayer) {
      closeVideoPlayer(existingPlayer);
      return;
    }
    try {
      document.querySelectorAll(".video-player").forEach(closeVideoPlayer);
      card.appendChild(makeVideoPlayer(video));
      button.textContent = "إغلاق المشغل";
      button.setAttribute("aria-expanded", "true");
    } catch {
      notify("تعذر إعداد مشغل هذا المقطع.");
    }
  } else if (button.dataset.action === "copy") {
    copyLink(video.url);
  } else if (button.dataset.action === "favorite") {
    favorites = favorites.includes(video.id)
      ? favorites.filter(id => id !== video.id)
      : [...favorites, video.id];
    saveFavorites();
    render();
  }
});

document.getElementById("shareLibrary").addEventListener("click", async () => {
  const shareData = {
    title: "مكتبة الشيخ يوسف الصادق الرقمية",
    text: "مكتبة مسجد بر الوالدين – الهلالية",
    url: window.location.href
  };
  if (navigator.share) {
    try {
      await navigator.share(shareData);
    } catch (error) {
      if (error.name !== "AbortError") notify("تعذرت مشاركة المكتبة.");
    }
    return;
  }
  copyLink(window.location.href);
});

loadVideos().catch(error => {
  elements.resultCount.textContent = error.message;
});
