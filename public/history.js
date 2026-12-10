import { renderRecipeCards } from "/recipe-render.js";

const accountEmail = document.querySelector("#account-email");
const logoutButton = document.querySelector("#logout-button");
const historyView = document.querySelector("#history-view");
const historyLoading = document.querySelector("#history-loading");
const historyError = document.querySelector("#history-error");
const historyErrorMessage = document.querySelector("#history-error-message");
const historyRetry = document.querySelector("#history-retry");
const historyEmpty = document.querySelector("#history-empty");
const historyList = document.querySelector("#history-list");
const detailView = document.querySelector("#detail-view");
const detailLoading = document.querySelector("#detail-loading");
const detailTitle = document.querySelector("#detail-title");
const detailDate = document.querySelector("#detail-date");
const detailCount = document.querySelector("#detail-count");
const detailImage = document.querySelector("#detail-image");
const detailIngredientList = document.querySelector("#detail-ingredient-list");
const detailRecipeGrid = document.querySelector("#detail-recipe-grid");
const detailNoRecipes = document.querySelector("#detail-no-recipes");
const deleteRecordButton = document.querySelector("#delete-record");
const toast = document.querySelector("#toast");

let toastTimer = null;
let selectedRecordId = "";

const recordId = new URLSearchParams(window.location.search).get("id");

initialize();

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } finally {
    window.location.assign("/login.html");
  }
});

historyRetry.addEventListener("click", loadHistory);
deleteRecordButton.addEventListener("click", deleteRecord);

async function initialize() {
  await loadSession();
  if (recordId) {
    await loadDetail(recordId);
  } else {
    await loadHistory();
  }
}

async function loadSession() {
  try {
    const response = await fetch("/api/me");
    if (!response.ok) {
      window.location.assign("/login.html");
      return;
    }
    const data = await response.json();
    accountEmail.textContent = data.user.email;
  } catch {
    showToast("无法连接服务器，请刷新页面重试");
  }
}

async function loadHistory() {
  historyLoading.classList.remove("hidden");
  historyError.classList.add("hidden");
  historyEmpty.classList.add("hidden");
  historyList.classList.add("hidden");

  try {
    const response = await fetch("/api/history");
    if (response.status === 401) {
      window.location.assign("/login.html");
      return;
    }
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "历史记录加载失败");
    }

    historyLoading.classList.add("hidden");
    if (!data.items.length) {
      historyEmpty.classList.remove("hidden");
      return;
    }
    renderHistoryList(data.items);
    historyList.classList.remove("hidden");
  } catch (error) {
    historyLoading.classList.add("hidden");
    historyError.classList.remove("hidden");
    historyErrorMessage.textContent = error.message;
  }
}

function renderHistoryList(items) {
  historyList.replaceChildren();
  for (const item of items) {
    const card = document.createElement("a");
    card.className = "history-card";
    card.href = `/history.html?id=${encodeURIComponent(item.id)}`;

    const imageWrap = document.createElement("div");
    imageWrap.className = "history-thumb";
    const image = document.createElement("img");
    image.src = item.imageUrl;
    image.alt = "本次识别使用的食材照片";
    image.loading = "lazy";
    imageWrap.append(image);

    const body = document.createElement("div");
    body.className = "history-card-body";

    const time = document.createElement("time");
    time.className = "history-date";
    time.dateTime = item.updatedAt;
    time.textContent = formatDate(item.updatedAt);

    const heading = document.createElement("h2");
    heading.textContent =
      item.recipeTitles.length > 0 ? item.recipeTitles.join(" · ") : "食材识别记录";

    const ingredients = document.createElement("p");
    ingredients.className = "history-ingredients";
    ingredients.textContent = item.ingredients
      .slice(0, 6)
      .map((ingredient) => ingredient.name)
      .join("、");

    const footer = document.createElement("div");
    footer.className = "history-card-footer";
    const summary = document.createElement("span");
    summary.textContent = item.recipeCount
      ? `${item.recipeCount} 份菜谱`
      : "尚未生成菜谱";
    const arrow = document.createElement("span");
    arrow.className = "history-arrow";
    arrow.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14M14 7l5 5-5 5"/></svg>';
    footer.append(summary, arrow);

    body.append(time, heading, ingredients, footer);
    card.append(imageWrap, body);
    historyList.append(card);
  }
}

async function loadDetail(id) {
  historyView.classList.add("hidden");
  detailView.classList.remove("hidden");
  detailView.classList.add("is-loading");
  detailLoading.classList.remove("hidden");

  try {
    const response = await fetch(`/api/history/${encodeURIComponent(id)}`);
    if (response.status === 401) {
      window.location.assign("/login.html");
      return;
    }
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "这条记录无法打开");
    }
    selectedRecordId = data.item.id;
    renderDetail(data.item);
    detailView.classList.remove("is-loading");
    detailLoading.classList.add("hidden");
  } catch (error) {
    showToast(error.message);
    window.setTimeout(() => window.location.assign("/history.html"), 900);
  }
}

function renderDetail(item) {
  const recipeCount = item.recipes.length;
  detailTitle.textContent = recipeCount
    ? recipeCount === 1
      ? item.recipes[0].title
      : `${item.recipes[0].title}等 ${recipeCount} 份菜谱`
    : "食材识别记录";
  detailDate.textContent = formatDate(item.updatedAt);
  detailCount.textContent = recipeCount
    ? `${recipeCount} 份菜谱 · 生成过 ${item.generationCount} 次`
    : "尚未生成菜谱";
  detailImage.src = item.imageUrl;
  detailImage.alt = "本次识别使用的食材照片";

  detailIngredientList.replaceChildren();
  for (const ingredient of item.ingredients) {
    const row = document.createElement("li");
    const name = document.createElement("span");
    const quantity = document.createElement("strong");
    name.textContent = ingredient.name;
    quantity.textContent = ingredient.quantity || "数量未知";
    row.append(name, quantity);
    detailIngredientList.append(row);
  }

  if (recipeCount) {
    renderRecipeCards(detailRecipeGrid, item.recipes);
    detailRecipeGrid.classList.remove("hidden");
    detailNoRecipes.classList.add("hidden");
  } else {
    detailRecipeGrid.replaceChildren();
    detailRecipeGrid.classList.add("hidden");
    detailNoRecipes.classList.remove("hidden");
  }
}

async function deleteRecord() {
  if (!selectedRecordId) return;
  const confirmed = window.confirm("确定删除这条记录吗？图片和保存的菜谱也会一起删除。");
  if (!confirmed) return;

  deleteRecordButton.disabled = true;
  deleteRecordButton.textContent = "正在删除";
  try {
    const response = await fetch(`/api/history/${encodeURIComponent(selectedRecordId)}`, {
      method: "DELETE"
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "删除失败，请重试");
    }
    window.location.assign("/history.html");
  } catch (error) {
    deleteRecordButton.disabled = false;
    deleteRecordButton.textContent = "删除这条记录";
    showToast(error.message);
  }
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "时间未知";
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("visible");
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2600);
}
