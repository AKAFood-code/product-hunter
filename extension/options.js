const DEFAULT_BASE_URL = "https://product-hunter-bay.vercel.app";

const baseUrlInput = document.getElementById("baseUrl");
const tokenInput = document.getElementById("token");
const statusEl = document.getElementById("status");

chrome.storage.local.get(["productHunterBaseUrl", "productHunterToken"], (result) => {
  baseUrlInput.value = result.productHunterBaseUrl || DEFAULT_BASE_URL;
  tokenInput.value = result.productHunterToken || "";
});

document.getElementById("save").addEventListener("click", () => {
  const baseUrl = (baseUrlInput.value || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const token = tokenInput.value.trim();

  chrome.storage.local.set(
    { productHunterBaseUrl: baseUrl, productHunterToken: token },
    () => {
      statusEl.textContent = "Saved.";
      setTimeout(() => (statusEl.textContent = ""), 2000);
    },
  );
});
