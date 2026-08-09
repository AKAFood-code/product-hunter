const DEFAULT_BASE_URL = "https://product-hunter-bay.vercel.app";
const content = document.getElementById("content");

function render(html) {
  content.innerHTML = html;
}

function money(n) {
  return n != null ? `$${n}` : "—";
}

async function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(["productHunterBaseUrl", "productHunterToken"], (result) => {
      resolve({
        baseUrl: result.productHunterBaseUrl || DEFAULT_BASE_URL,
        token: result.productHunterToken || "",
      });
    });
  });
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function extractFromTab(tabId) {
  try {
    return await chrome.tabs.sendMessage(tabId, { type: "PRODUCT_HUNTER_EXTRACT" });
  } catch {
    return null;
  }
}

async function fetchCollections(baseUrl, token) {
  try {
    const res = await fetch(`${baseUrl}/api/extension/collections`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.collections || [];
  } catch {
    return [];
  }
}

async function fetchProducts(baseUrl, token) {
  try {
    const res = await fetch(`${baseUrl}/api/extension/products`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.products || [];
  } catch {
    return [];
  }
}

async function extractGenericFromTab(tabId) {
  try {
    return await chrome.tabs.sendMessage(tabId, { type: "PRODUCT_HUNTER_EXTRACT_GENERIC" });
  } catch {
    return null;
  }
}

async function saveToApi(path, baseUrl, token, body) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function renderNoToken() {
  render(`
    <p class="ph-hint">You haven't connected this extension to your dashboard yet.</p>
    <button class="ph-primary" id="openSettings">Open Settings</button>
  `);
  document.getElementById("openSettings").addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
  });
}

function renderNoContentScript() {
  render(`
    <p class="ph-hint">Couldn't read this page. Try reloading the Amazon tab, then reopen this
    popup.</p>
  `);
}

function renderProduct(product, { baseUrl, token, collections }) {
  render(`
    <div class="ph-product">
      <img src="${product.imageUrl || ""}" alt="" onerror="this.style.visibility='hidden'" />
      <div class="ph-product-info">
        <div class="ph-title">${product.title || "Untitled product"}</div>
        <div class="ph-meta">
          ${money(product.price)} · ${product.rating ?? "—"}★ · ${product.reviewCount ?? "—"} reviews
        </div>
        ${
          product.bsr
            ? `<div class="ph-meta">BSR #${product.bsr.toLocaleString()}${product.bsrCategory ? ` in ${product.bsrCategory}` : ""}</div>`
            : ""
        }
        <div class="ph-meta">${product.sellerName || "Seller unknown"}</div>
      </div>
    </div>

    <div class="ph-row">
      <label class="ph-field">
        <span>Priority</span>
        <select id="priority">
          <option value="LOW">Low</option>
          <option value="MEDIUM" selected>Medium</option>
          <option value="HIGH">High</option>
        </select>
      </label>
      <label class="ph-field">
        <span>Collection</span>
        <select id="collection">
          <option value="">None</option>
          ${collections.map((c) => `<option value="${c.id}">${c.name}</option>`).join("")}
        </select>
      </label>
    </div>

    <label class="ph-field">
      <span>Tags</span>
      <input id="tags" type="text" placeholder="comma, separated" />
    </label>

    <label class="ph-field">
      <span>Notes</span>
      <textarea id="notes" placeholder="Optional"></textarea>
    </label>

    <div id="feedback"></div>

    <div class="ph-actions">
      <button class="ph-primary" id="saveProduct">Save Product</button>
      ${product.sellerName ? '<button class="ph-secondary" id="saveSeller">Save Seller</button>' : ""}
    </div>
  `);

  const feedback = document.getElementById("feedback");

  document.getElementById("saveProduct").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = "Saving…";
    feedback.innerHTML = "";
    try {
      const tags = document.getElementById("tags").value;
      const result = await saveToApi("/api/extension/products", baseUrl, token, {
        asin: product.asin,
        url: product.url,
        title: product.title,
        price: product.price,
        rating: product.rating,
        reviewCount: product.reviewCount,
        brand: product.brand,
        imageUrl: product.imageUrl,
        category: product.category,
        bsr: product.bsr,
        bsrCategory: product.bsrCategory,
        sellerName: product.sellerName,
        sellerUrl: product.sellerUrl,
        sellerExternalId: product.sellerExternalId,
        priority: document.getElementById("priority").value,
        collectionId: document.getElementById("collection").value || null,
        notes: document.getElementById("notes").value || null,
        tags: tags ? tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
      });
      feedback.innerHTML = `
        <p class="ph-badge">✓ ${result.alreadyExisted ? "Updated existing product" : "Product saved"}</p>
        <a href="${baseUrl}/dashboard/products/${result.productId}" target="_blank" class="ph-hint">
          Open in Product Hunter →
        </a>
      `;
      btn.textContent = "Save Product";
      btn.disabled = false;
    } catch (err) {
      feedback.innerHTML = `<p class="ph-error">${err.message}</p>`;
      btn.textContent = "Save Product";
      btn.disabled = false;
    }
  });

  const saveSellerBtn = document.getElementById("saveSeller");
  if (saveSellerBtn) {
    saveSellerBtn.addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = "Saving…";
      feedback.innerHTML = "";
      try {
        const result = await saveToApi("/api/extension/sellers", baseUrl, token, {
          sellerName: product.sellerName,
          sellerUrl: product.sellerUrl,
          sellerExternalId: product.sellerExternalId,
        });
        feedback.innerHTML = `
          <p class="ph-badge">✓ ${result.alreadyExisted ? "Seller already saved" : "Seller saved"}</p>
          <a href="${baseUrl}/dashboard/sellers/${result.sellerId}" target="_blank" class="ph-hint">
            Open in Product Hunter →
          </a>
        `;
      } catch (err) {
        feedback.innerHTML = `<p class="ph-error">${err.message}</p>`;
      }
      btn.textContent = "Save Seller";
      btn.disabled = false;
    });
  }
}

function renderSourcingMatch(page, { baseUrl, token, products }) {
  render(`
    <div class="ph-product">
      <img src="${page.imageUrl || ""}" alt="" onerror="this.style.visibility='hidden'" />
      <div class="ph-product-info">
        <div class="ph-title">${page.title || "Untitled page"}</div>
        <div class="ph-meta">${page.siteName || ""}</div>
      </div>
    </div>
    <p class="ph-hint">Not an Amazon page — save this as a sourcing lead linked to one of your
    tracked products.</p>

    <label class="ph-field">
      <span>Link to product</span>
      <input id="productSearch" type="text" placeholder="Search your products…" autocomplete="off" />
    </label>
    <div id="pickerArea"></div>

    <label class="ph-field">
      <span>Source price</span>
      <input id="sourcePrice" type="number" step="0.01" placeholder="Optional" />
    </label>

    <label class="ph-field">
      <span>Notes</span>
      <textarea id="notes" placeholder="Optional"></textarea>
    </label>

    <div id="feedback"></div>

    <div class="ph-actions">
      <button class="ph-primary" id="saveMatch" disabled>Save Sourcing Match</button>
    </div>
  `);

  let selectedProduct = null;
  const pickerArea = document.getElementById("pickerArea");
  const searchInput = document.getElementById("productSearch");
  const saveBtn = document.getElementById("saveMatch");
  const feedback = document.getElementById("feedback");

  function renderPicker() {
    if (selectedProduct) {
      pickerArea.innerHTML = `
        <div class="ph-picker-selected">
          <span>Linked to: ${selectedProduct.title || selectedProduct.asin || "Untitled"}</span>
          <button type="button" id="clearSelection">change</button>
        </div>
      `;
      document.getElementById("clearSelection").addEventListener("click", () => {
        selectedProduct = null;
        searchInput.value = "";
        saveBtn.disabled = true;
        renderPicker();
        searchInput.focus();
      });
      return;
    }

    const query = searchInput.value.trim().toLowerCase();
    const matches = (query ? products.filter((p) => (p.title || "").toLowerCase().includes(query)) : products).slice(0, 8);

    if (matches.length === 0) {
      pickerArea.innerHTML = `<p class="ph-hint">No matching products.</p>`;
      return;
    }

    pickerArea.innerHTML = `
      <div class="ph-picker-results">
        ${matches
          .map(
            (p) => `
          <button type="button" class="ph-picker-item" data-id="${p.id}">
            <img src="${p.image_url || ""}" alt="" onerror="this.style.visibility='hidden'" />
            <span>${p.title || p.asin || "Untitled"}</span>
          </button>
        `,
          )
          .join("")}
      </div>
    `;

    pickerArea.querySelectorAll(".ph-picker-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedProduct = products.find((p) => p.id === btn.dataset.id);
        saveBtn.disabled = false;
        renderPicker();
      });
    });
  }

  searchInput.addEventListener("input", renderPicker);
  renderPicker();

  saveBtn.addEventListener("click", async () => {
    if (!selectedProduct) return;
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving…";
    feedback.innerHTML = "";
    try {
      const priceValue = document.getElementById("sourcePrice").value;
      const result = await saveToApi("/api/extension/sourcing-matches", baseUrl, token, {
        usProductId: selectedProduct.id,
        sourceUrl: page.url,
        sourceTitle: page.title,
        sourcePrice: priceValue ? Number(priceValue) : null,
        sourceMarketplace: page.siteName,
        imageUrl: page.imageUrl,
        notes: document.getElementById("notes").value || null,
      });
      feedback.innerHTML = `
        <p class="ph-badge">✓ Sourcing match saved</p>
        <a href="${baseUrl}/dashboard/products/${selectedProduct.id}" target="_blank" class="ph-hint">
          Open product in Product Hunter →
        </a>
      `;
      saveBtn.textContent = "Save Sourcing Match";
      saveBtn.disabled = false;
    } catch (err) {
      feedback.innerHTML = `<p class="ph-error">${err.message}</p>`;
      saveBtn.textContent = "Save Sourcing Match";
      saveBtn.disabled = false;
    }
  });
}

async function main() {
  const { baseUrl, token } = await getSettings();
  if (!token) {
    renderNoToken();
    return;
  }

  const tab = await getActiveTab();
  const isAmazon = tab?.url && /^https:\/\/www\.amazon\.com\//.test(tab.url);

  if (!isAmazon) {
    const [page, products] = await Promise.all([
      extractGenericFromTab(tab?.id),
      fetchProducts(baseUrl, token),
    ]);
    if (!page) {
      renderNoContentScript();
      return;
    }
    if (products.length === 0) {
      render(`<p class="ph-hint">Save at least one Amazon product first — sourcing leads need
      something to link to.</p>`);
      return;
    }
    renderSourcingMatch(page, { baseUrl, token, products });
    return;
  }

  const [product, collections] = await Promise.all([
    extractFromTab(tab.id),
    fetchCollections(baseUrl, token),
  ]);
  if (!product) {
    renderNoContentScript();
    return;
  }

  if (!product.isProductPage) {
    if (product.sellerName) {
      renderProduct(product, { baseUrl, token, collections });
    } else {
      render(`<p class="ph-hint">No product detected on this page yet.</p>`);
    }
    return;
  }

  renderProduct(product, { baseUrl, token, collections });
}

main();
