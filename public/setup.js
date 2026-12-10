const keyForm = document.querySelector("#key-form");
const apiKeyInput = document.querySelector("#api-key");
const saveButton = document.querySelector("#save-key");
const keyMessage = document.querySelector("#key-message");
const successPanel = document.querySelector("#setup-success");

keyForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const apiKey = apiKeyInput.value.trim();
  if (!apiKey) {
    setMessage("请粘贴 API 密钥", true);
    apiKeyInput.focus();
    return;
  }

  saveButton.disabled = true;
  saveButton.innerHTML =
    '<span class="spinner" aria-hidden="true"></span><span>正在保存</span>';
  setMessage("");

  try {
    const response = await fetch("/api/setup/ai-key", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey })
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "保存失败，请重试");
    }

    apiKeyInput.value = "";
    keyForm.classList.add("hidden");
    successPanel.classList.remove("hidden");
    refreshSetupMessage(data.lastFour);
  } catch (error) {
    setMessage(error.message, true);
    saveButton.disabled = false;
    saveButton.innerHTML = "<span>保存密钥</span>";
  }
});

function refreshSetupMessage(lastFour) {
  const note = document.querySelector(".setup-note");
  note.textContent = `已保存尾号为 ${lastFour} 的密钥，密钥内容不会显示。`;
}

function setMessage(text, isError = false) {
  keyMessage.textContent = text;
  keyMessage.classList.toggle("error", isError);
}
