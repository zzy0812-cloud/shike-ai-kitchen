import { renderRecipeCards } from "/recipe-render.js";

const accountEmail = document.querySelector("#account-email");
const logoutButton = document.querySelector("#logout-button");
const fileInput = document.querySelector("#file-input");
const chooseFileButton = document.querySelector("#choose-file");
const changeImageButton = document.querySelector("#change-image");
const dropZone = document.querySelector("#drop-zone");
const uploadEmpty = document.querySelector("#upload-empty");
const imagePreview = document.querySelector("#image-preview");
const imageMeta = document.querySelector("#image-meta");
const imageName = document.querySelector("#image-name");
const ingredientEmpty = document.querySelector("#ingredient-empty");
const recognizeReady = document.querySelector("#recognize-ready");
const recognizeButton = document.querySelector("#recognize-button");
const recognizeMessage = document.querySelector("#recognize-message");
const recognizingState = document.querySelector("#recognizing-state");
const recognizedState = document.querySelector("#recognized-state");
const ingredientList = document.querySelector("#ingredient-list");
const ingredientCount = document.querySelector("#ingredient-count");
const ingredientTotal = document.querySelector("#ingredient-total");
const addIngredientForm = document.querySelector("#add-ingredient-form");
const newIngredientInput = document.querySelector("#new-ingredient");
const generateRecipesButton = document.querySelector("#generate-recipes");
const generateMessage = document.querySelector("#generate-message");
const previewState = document.querySelector("#preview-state");
const stepNumber = document.querySelector("#step-number");
const stepLabel = document.querySelector("#step-label");
const progressUpload = document.querySelector("#progress-upload");
const progressRecognize = document.querySelector("#progress-recognize");
const progressRecipes = document.querySelector("#progress-recipes");
const recipesSection = document.querySelector("#recipes-section");
const recipesTitle = document.querySelector("#recipes-title");
const recipesSubtitle = document.querySelector("#recipes-subtitle");
const regenerateRecipesButton = document.querySelector("#regenerate-recipes");
const recipeLoading = document.querySelector("#recipe-loading");
const recipeError = document.querySelector("#recipe-error");
const recipeErrorMessage = document.querySelector("#recipe-error-message");
const retryRecipesButton = document.querySelector("#retry-recipes");
const recipeGrid = document.querySelector("#recipe-grid");
const toast = document.querySelector("#toast");

let previewUrl = "";
let currentFile = null;
let recognitionId = "";
let confirmedIngredients = [];
let toastTimer = null;
let generationInFlight = false;

loadSession();

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } finally {
    window.location.assign("/login.html");
  }
});

chooseFileButton.addEventListener("click", () => fileInput.click());
changeImageButton.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", () => {
  const [file] = fileInput.files;
  if (file) showPreview(file);
  fileInput.value = "";
});

for (const eventName of ["dragenter", "dragover"]) {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.add("is-dragging");
  });
}

for (const eventName of ["dragleave", "drop"]) {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.remove("is-dragging");
  });
}

dropZone.addEventListener("drop", (event) => {
  const [file] = event.dataTransfer.files;
  if (file) showPreview(file);
});

recognizeButton.addEventListener("click", recognizeCurrentImage);
addIngredientForm.addEventListener("submit", handleAddIngredient);
generateRecipesButton.addEventListener("click", generateRecipes);
regenerateRecipesButton.addEventListener("click", generateRecipes);
retryRecipesButton.addEventListener("click", generateRecipes);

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

function showPreview(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    showToast("请选择 JPG、PNG 或 WebP 图片");
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    showToast("图片不能超过 8 MB");
    return;
  }

  currentFile = file;
  recognitionId = "";
  confirmedIngredients = [];
  setMessage(recognizeMessage, "");
  resetRecipeOutput();
  setBusy(recognizeButton, false, "识别食材");

  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file);
  imagePreview.src = previewUrl;
  imageName.textContent = `${file.name} · ${formatBytes(file.size)}`;
  uploadEmpty.classList.add("hidden");
  imagePreview.classList.remove("hidden");
  imageMeta.classList.remove("hidden");
  dropZone.classList.add("has-image");
  showPanelState("ready");
  setStep("02", "识别食材");
  progressUpload.classList.add("active");
  progressRecognize.classList.remove("active");
  progressRecipes.classList.remove("active");
  previewState.textContent = "等待识别";
  showToast("照片已加入识别台");
}

async function recognizeCurrentImage() {
  if (!currentFile) return;

  resetRecipeOutput();
  setStep("02", "识别食材");
  setPanelState("recognizing");
  progressRecognize.classList.add("active");
  progressRecipes.classList.remove("active");
  setBusy(recognizeButton, true, "正在识别");
  setMessage(recognizeMessage, "");

  try {
    const prepared = await prepareImage(currentFile);
    const response = await fetch("/api/recognize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageData: prepared.imageData,
        mimeType: prepared.mimeType
      })
    });
    const data = await response.json();
    if (response.status === 401) {
      window.location.assign("/login.html");
      return;
    }
    if (!response.ok) {
      throw new Error(data.error || "识别失败，请稍后重试");
    }

    recognitionId = data.recognitionId;
    confirmedIngredients = data.ingredients;
    imagePreview.src = `${data.imageUrl}?v=${Date.now()}`;
    renderIngredients();
    setPanelState("recognized");
    setStep("02", "确认食材");
    previewState.textContent = "已识别";
    showToast(
      confirmedIngredients.length
        ? `识别到 ${confirmedIngredients.length} 种食材`
        : "没有识别到明确食材，请手动补充"
    );
  } catch (error) {
    setPanelState("ready");
    progressRecognize.classList.remove("active");
    previewState.textContent = "识别失败";
    setMessage(recognizeMessage, error.message, true);
    setBusy(recognizeButton, false, "重新识别");
  }
}

async function prepareImage(file) {
  const image = await decodeImageFile(file);

  const maxEdge = 1536;
  const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image.source, 0, 0, width, height);
  image.close();

  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.86)
  );
  if (!blob) throw new Error("图片处理失败，请更换照片");

  return {
    imageData: await blobToDataUrl(blob),
    mimeType: "image/jpeg"
  };
}

async function decodeImageFile(file) {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        close: () => bitmap.close()
      };
    } catch {
      // Older mobile browsers may reject createImageBitmap for some formats.
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("浏览器无法读取这张图片，请更换照片"));
      element.src = objectUrl;
    });
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      close: () => URL.revokeObjectURL(objectUrl)
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("图片读取失败"));
    reader.readAsDataURL(blob);
  });
}

function renderIngredients() {
  ingredientList.replaceChildren();
  confirmedIngredients.forEach((ingredient, index) => {
    const row = document.createElement("div");
    row.className = "ingredient-row";
    if (ingredient.confidence !== null && ingredient.confidence < 0.6) {
      row.classList.add("low-confidence");
      row.title = "模型对这项食材的把握较低，请确认";
    }

    const nameInput = document.createElement("input");
    nameInput.className = "ingredient-name";
    nameInput.value = ingredient.name;
    nameInput.maxLength = 40;
    nameInput.setAttribute("aria-label", `第 ${index + 1} 种食材名称`);
    nameInput.addEventListener("input", () => {
      confirmedIngredients[index].name = nameInput.value;
      clearGeneratedState();
    });

    const quantityInput = document.createElement("input");
    quantityInput.className = "ingredient-quantity";
    quantityInput.value = ingredient.quantity || "数量未知";
    quantityInput.maxLength = 40;
    quantityInput.setAttribute("aria-label", `${ingredient.name || "食材"}的数量`);
    quantityInput.addEventListener("input", () => {
      confirmedIngredients[index].quantity = quantityInput.value;
      clearGeneratedState();
    });

    const removeButton = document.createElement("button");
    removeButton.className = "remove-ingredient";
    removeButton.type = "button";
    removeButton.setAttribute("aria-label", `删除 ${ingredient.name || "这项食材"}`);
    removeButton.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    removeButton.addEventListener("click", () => {
      confirmedIngredients.splice(index, 1);
      renderIngredients();
      clearGeneratedState();
    });

    row.append(nameInput, quantityInput, removeButton);
    ingredientList.append(row);
  });
  updateIngredientCount();
}

function updateIngredientCount() {
  ingredientTotal.textContent = `${confirmedIngredients.length} 种`;
  ingredientCount.textContent = confirmedIngredients.length
    ? "检查名称和数量，不需要的可以直接删除。"
    : "没有识别到明确食材，请在下方手动补充。";
  generateRecipesButton.disabled = confirmedIngredients.length === 0;
}

function handleAddIngredient(event) {
  event.preventDefault();
  const name = newIngredientInput.value.trim();
  if (!name) {
    newIngredientInput.focus();
    return;
  }
  confirmedIngredients.push({
    name: name.slice(0, 40),
    quantity: "数量未知",
    confidence: null
  });
  newIngredientInput.value = "";
  renderIngredients();
  clearGeneratedState();
  ingredientList.lastElementChild?.querySelector(".ingredient-quantity")?.focus();
}

async function generateRecipes() {
  if (generationInFlight) return;
  if (!recognitionId) {
    showToast("请先识别照片");
    return;
  }

  const ingredients = confirmedIngredients
    .map((item) => ({
      name: item.name.trim().slice(0, 40),
      quantity: (item.quantity || "数量未知").trim().slice(0, 40),
      confidence: item.confidence
    }))
    .filter((item) => item.name);

  if (!ingredients.length) {
    setMessage(generateMessage, "请至少保留一种食材", true);
    return;
  }

  setStep("03", "生成菜谱");
  progressRecipes.classList.add("active");
  previewState.textContent = "生成中";
  recipesSection.classList.remove("hidden");
  recipesTitle.textContent = "正在安排这一餐";
  recipesSubtitle.textContent = "根据已确认的食材生成两份不同思路的菜谱。";
  recipeLoading.classList.remove("hidden");
  recipeError.classList.add("hidden");
  recipeGrid.classList.add("hidden");
  regenerateRecipesButton.classList.add("hidden");
  setGenerationBusy(true);
  setBusy(generateRecipesButton, true, "正在生成");
  setMessage(generateMessage, "");

  try {
    const response = await fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recognitionId, ingredients })
    });
    const data = await response.json();
    if (response.status === 401) {
      window.location.assign("/login.html");
      return;
    }
    if (!response.ok) {
      throw new Error(data.error || "菜谱生成失败，请重试");
    }

    renderRecipeCards(recipeGrid, data.recipes);
    recipesTitle.textContent = "今晚可以做";
    recipesSubtitle.textContent = `根据 ${ingredients.length} 种食材，为你整理出 ${data.recipes.length} 份菜谱。修改食材后可重新生成。`;
    recipeLoading.classList.add("hidden");
    recipeError.classList.add("hidden");
    recipeGrid.classList.remove("hidden");
    regenerateRecipesButton.classList.remove("hidden");
    previewState.textContent = "菜谱已生成";
    setGenerationBusy(false);
    setBusy(generateRecipesButton, false, "重新生成");
    showToast(`已生成 ${data.recipes.length} 份菜谱`);
    recipesSection.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    recipeLoading.classList.add("hidden");
    recipeError.classList.remove("hidden");
    recipeGrid.classList.add("hidden");
    recipeErrorMessage.textContent = error.message;
    progressRecipes.classList.remove("active");
    previewState.textContent = "生成失败";
    setGenerationBusy(false);
    setBusy(generateRecipesButton, false, "重新生成");
    setMessage(generateMessage, error.message, true);
  }
}

function setGenerationBusy(isBusy) {
  generationInFlight = isBusy;
  ingredientList.querySelectorAll("input, button").forEach((control) => {
    control.disabled = isBusy;
  });
  newIngredientInput.disabled = isBusy;
  addIngredientForm.querySelector("button").disabled = isBusy;
  changeImageButton.disabled = isBusy;
  fileInput.disabled = isBusy;
  regenerateRecipesButton.disabled = isBusy;
  retryRecipesButton.disabled = isBusy;
}

function clearGeneratedState() {
  setMessage(generateMessage, "");
  resetRecipeOutput();
  setStep("02", "确认食材");
  progressRecipes.classList.remove("active");
  generateRecipesButton.disabled = confirmedIngredients.length === 0;
  generateRecipesButton.innerHTML =
    '<span>生成菜谱</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M5 12h14M14 7l5 5-5 5"/></svg>';
}

function resetRecipeOutput() {
  recipesSection.classList.add("hidden");
  recipeLoading.classList.add("hidden");
  recipeError.classList.add("hidden");
  recipeGrid.classList.add("hidden");
  regenerateRecipesButton.classList.add("hidden");
  recipeGrid.replaceChildren();
}

function setPanelState(state) {
  ingredientEmpty.classList.add("hidden");
  recognizeReady.classList.toggle("hidden", state !== "ready");
  recognizingState.classList.toggle("hidden", state !== "recognizing");
  recognizedState.classList.toggle("hidden", state !== "recognized");
}

function showPanelState(state) {
  setPanelState(state);
}

function setStep(number, label) {
  stepNumber.textContent = number;
  stepLabel.textContent = label;
}

function setBusy(button, busy, label) {
  button.disabled = busy;
  button.innerHTML = busy
    ? `<span class="spinner" aria-hidden="true"></span><span>${escapeHtml(label)}</span>`
    : `<span>${escapeHtml(label)}</span>`;
}

function setMessage(element, text, isError = false) {
  element.textContent = text;
  element.classList.toggle("error", isError);
}

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("visible");
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2600);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
