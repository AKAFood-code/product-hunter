// Runs on amazon.com product pages. Extraction is best-effort — Amazon
// changes markup often and shows different layouts (FBA/FBM/Buy Box/mobile),
// so every extractor tries several selectors and the popup lets the user
// correct anything before saving.

function extractASIN(url) {
  const patterns = [/\/dp\/([A-Z0-9]{10})/, /\/gp\/product\/([A-Z0-9]{10})/];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

function getFirstText(selectors) {
  for (const selector of selectors) {
    const el = document.querySelector(selector);
    const text = el?.textContent?.trim();
    if (text) return text;
  }
  return null;
}

function getFirstAttr(selectors, attr) {
  for (const selector of selectors) {
    const el = document.querySelector(selector);
    const value = el?.getAttribute(attr);
    if (value) return value;
  }
  return null;
}

function parseInteger(text) {
  if (!text) return null;
  const cleaned = text.replace(/[^\d]/g, "");
  return cleaned ? Number(cleaned) : null;
}

function parsePrice(text) {
  if (!text) return null;
  const cleaned = text.replace(/[^\d.]/g, "");
  const value = Number(cleaned);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function parseRating(text) {
  if (!text) return null;
  const match = text.match(/(\d+(\.\d+)?)\s*out of/);
  const value = match ? Number(match[1]) : null;
  return Number.isFinite(value) ? value : null;
}

function extractTitle() {
  return getFirstText(["#productTitle"]);
}

function extractPriceText() {
  return getFirstText([
    ".a-price .a-offscreen",
    "#priceblock_ourprice",
    "#priceblock_dealprice",
    "#corePrice_feature_div .a-price .a-offscreen",
  ]);
}

function extractRatingText() {
  return (
    getFirstAttr(["#acrPopover"], "title") ??
    getFirstText([
      "span[data-hook='rating-out-of-text']",
      "#acrPopover .a-icon-alt",
      "#averageCustomerReviews .a-icon-alt",
    ])
  );
}

function extractReviewCountText() {
  return getFirstText([
    "#acrCustomerReviewText",
    "span[data-hook='total-review-count']",
  ]);
}

function extractImage() {
  return (
    document.querySelector("#landingImage")?.src ??
    document.querySelector("#imgTagWrapperId img")?.src ??
    document.querySelector("#main-image")?.src ??
    null
  );
}

function extractBrand() {
  const text = getFirstText(["#bylineInfo", "#brand", ".po-brand .po-break-word"]);
  if (!text) return null;
  return text.replace(/^(Visit the|Brand:)\s*/i, "").replace(/\s*Store$/i, "").trim();
}

function extractBSR() {
  const candidates = [
    "#detailBulletsWrapper_feature_div",
    "#detailBullets_feature_div",
    "#productDetails_detailBullets_sections1",
    "#productDetails_db_sections",
  ];

  for (const selector of candidates) {
    const text = document.querySelector(selector)?.textContent;
    if (!text) continue;
    const match = text.match(/Best Sellers Rank[^#\d]*#\s*([\d,]+)\s*in\s*([^(#\n]+)/i);
    if (match) {
      return { bsr: parseInteger(match[1]), bsrCategory: match[2].trim() };
    }
  }
  return { bsr: null, bsrCategory: null };
}

function extractCategory() {
  const crumbs = document.querySelectorAll(
    "#wayfinding-breadcrumbs_feature_div a",
  );
  if (!crumbs.length) return null;
  return crumbs[crumbs.length - 1]?.textContent?.trim() ?? null;
}

function extractSeller() {
  const candidates = [
    "#sellerProfileTriggerId",
    "#merchant-info a",
    "#tabular-buybox-container a[href*='seller=']",
  ];
  for (const selector of candidates) {
    const el = document.querySelector(selector);
    if (el) {
      const name = el.textContent?.trim();
      const href = el.getAttribute("href");
      if (name) {
        return {
          sellerName: name,
          sellerUrl: href ? new URL(href, location.href).href : null,
        };
      }
    }
  }

  // Fallback: "Ships from and sold by Amazon.com" style text with no link
  const merchantText = getFirstText(["#merchant-info"]);
  if (merchantText) {
    return { sellerName: merchantText.replace(/^.*sold by\s*/i, "").trim(), sellerUrl: null };
  }

  return { sellerName: null, sellerUrl: null };
}

function extractProduct() {
  const asin = extractASIN(location.href);
  const seller = extractSeller();
  const { bsr, bsrCategory } = extractBSR();
  return {
    isProductPage: Boolean(asin && extractTitle()),
    asin,
    url: location.href.split("?")[0],
    title: extractTitle(),
    price: parsePrice(extractPriceText()),
    rating: parseRating(extractRatingText()),
    reviewCount: parseInteger(extractReviewCountText()),
    brand: extractBrand(),
    imageUrl: extractImage(),
    category: extractCategory(),
    bsr,
    bsrCategory,
    sellerName: seller.sellerName,
    sellerUrl: seller.sellerUrl,
  };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "PRODUCT_HUNTER_EXTRACT") {
    sendResponse(extractProduct());
  }
  return true;
});
