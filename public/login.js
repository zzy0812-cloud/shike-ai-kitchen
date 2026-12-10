const emailForm = document.querySelector("#email-form");
const codeForm = document.querySelector("#code-form");
const emailInput = document.querySelector("#email");
const codeInput = document.querySelector("#code");
const sendButton = document.querySelector("#send-button");
const verifyButton = document.querySelector("#verify-button");
const resendButton = document.querySelector("#resend-button");
const sendMessage = document.querySelector("#send-message");
const verifyMessage = document.querySelector("#verify-message");
const sentEmail = document.querySelector("#sent-email");
const devCode = document.querySelector("#dev-code");

let currentEmail = "";
let resendTimer = null;

emailForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = emailInput.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setMessage(sendMessage, "请输入有效的邮箱地址", true);
    emailInput.focus();
    return;
  }

  await sendCode(email);
});

codeForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const token = codeInput.value.replace(/\D/g, "");
  if (token.length !== 6) {
    setMessage(verifyMessage, "请输入完整的 6 位验证码", true);
    codeInput.focus();
    return;
  }

  setBusy(verifyButton, true, "正在验证");
  setMessage(verifyMessage, "");
  try {
    const response = await fetch("/api/auth/verify-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: currentEmail, token })
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "验证失败，请重试");
    }
    setMessage(verifyMessage, "登录成功，正在进入识别台");
    window.location.assign("/");
  } catch (error) {
    setMessage(verifyMessage, error.message, true);
    setBusy(verifyButton, false, "登录");
  }
});

resendButton.addEventListener("click", async () => {
  if (resendButton.disabled) return;
  await sendCode(currentEmail, true);
});

codeInput.addEventListener("input", () => {
  codeInput.value = codeInput.value.replace(/\D/g, "").slice(0, 6);
});

async function sendCode(email, isResend = false) {
  currentEmail = email;
  setBusy(sendButton, true, "正在发送");
  if (isResend) {
    resendButton.disabled = true;
    resendButton.textContent = "正在发送";
  }
  setMessage(sendMessage, "");

  try {
    const response = await fetch("/api/auth/send-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "验证码发送失败");
    }

    emailForm.classList.add("hidden");
    codeForm.classList.remove("hidden");
    sentEmail.textContent = email;
    codeInput.value = "";
    codeInput.focus();

    if (data.devCode) {
      devCode.classList.add("visible");
      devCode.innerHTML = `本地测试验证码：<strong>${escapeHtml(data.devCode)}</strong>`;
    }
    startResendCountdown();
  } catch (error) {
    setMessage(sendMessage, error.message, true);
    setBusy(sendButton, false, "发送验证码");
    if (isResend) {
      resendButton.disabled = false;
      resendButton.textContent = "重新发送";
    }
  }
}

function startResendCountdown() {
  window.clearInterval(resendTimer);
  let remaining = 60;
  resendButton.disabled = true;
  resendButton.textContent = `${remaining}s 后重发`;
  resendTimer = window.setInterval(() => {
    remaining -= 1;
    if (remaining <= 0) {
      window.clearInterval(resendTimer);
      resendButton.disabled = false;
      resendButton.textContent = "重新发送";
      return;
    }
    resendButton.textContent = `${remaining}s 后重发`;
  }, 1000);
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

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
