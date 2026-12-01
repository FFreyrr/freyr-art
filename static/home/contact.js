const form = document.querySelector(".contact-form");
const status = form.querySelector(".contact-status");
const send = form.querySelector("button");
const fields = Array.from(form.querySelectorAll("[required]"));

for (const field of fields) {
  field.addEventListener("input", () => {
    field.setCustomValidity("");
    status.textContent = "";
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (send.disabled) return;
  for (const field of fields) {
    if (!field.value.trim()) {
      field.setCustomValidity("请填写此项。");
      field.reportValidity();
      return;
    }
  }

  const data = new URLSearchParams(new FormData(form));
  data.set("_url", location.origin + location.pathname);
  send.disabled = true;
  fields.forEach(field => { field.readOnly = true; });
  status.textContent = "正在发送…";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const endpoint = new URL(form.action);
    endpoint.pathname = "/ajax" + endpoint.pathname;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Accept": "application/json" },
      body: data,
      signal: controller.signal
    });
    const result = await response.json();
    if (!response.ok || String(result.success) !== "true") throw new Error();
    form.reset();
    status.textContent = "留言已提交，谢谢联系！";
  } catch {
    status.textContent = "暂时无法确认提交，留言已保留。你可以稍后重试，或直接发邮件。";
  } finally {
    clearTimeout(timeout);
    fields.forEach(field => { field.readOnly = false; });
    send.disabled = false;
  }
});
