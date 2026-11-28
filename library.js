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
  const open = document.createElement("a");
  open.className = "btn small";
  open.href = video.url;
  open.target = "_blank";
  open.rel = "noopener noreferrer";
  open.textContent = "▶ مشاهدة";
  open.setAttribute("aria-label", `مشاهدة ${video.title} على ${video.platform}`);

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
  actions.append(open, copy, favorite);
  card.append(top, title, description, actions);
  return card;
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
  if (button.dataset.action === "copy") {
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
