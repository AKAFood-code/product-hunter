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
  // Amazon has multiple PDP layouts (classic detail bullets, tech spec
  // tables, the newer redesign) and this section is sometimes lazy-loaded
  // as you scroll — searching the whole rendered page text is far more
  // resilient than guessing today's container id.
  const text = document.body.innerText || "";
  const match = text.match(/Best Sellers Rank[^#\d]*#\s*([\d,]+)\s*in\s*([^(#\n]+)/i);
  if (match) {
    return { bsr: parseInteger(match[1]), bsrCategory: match[2].trim() };
  }
  return { bsr: null, bsrCategory: null };
}

function findExpanderButton() {
  const candidates = Array.from(document.querySelectorAll("a, button, span, div"));
  return candidates.find((el) => {
    if (el.children.length > 0) return false; // leaf nodes only
    const text = el.textContent?.trim().toLowerCase();
    return (
      text === "see all product specifications" ||
      text === "see more product details" ||
      text === "product information"
    );
  });
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// On Amazon's newer PDP layout, the "Best Sellers Rank" text doesn't exist
// in the DOM at all until an accordion is expanded — it's not just hidden.
// Click through it once and give React a moment to render before retrying.
async function ensureDetailsExpanded() {
  const btn = findExpanderButton();
  if (!btn) return;
  btn.click();
  await wait(500);
}

function extractCategory() {
  const crumbs = document.querySelectorAll(
    "#wayfinding-breadcrumbs_feature_div a",
  );
  if (!crumbs.length) return null;
  return crumbs[crumbs.length - 1]?.textContent?.trim() ?? null;
}

// Amazon's seller links (e.g. .../at-a-glance.html?...&seller=A2XXXX&asin=B0YYYY&...)
// bake the *currently viewed product's* ASIN into the URL, so the same
// seller gets a different-looking link on every product page. The
// `seller=` param is Amazon's actual stable seller id — extract it and
// build a clean, canonical storefront link instead of storing the raw
// (ASIN-polluted) URL.
function extractSellerExternalId(url) {
  try {
    return new URL(url, location.href).searchParams.get("seller");
  } catch {
    return null;
  }
}

// When Amazon itself is the seller ("Shipper / Seller: Amazon.com"), there's
// no seller id or link to dedupe by — without this, every self-fulfilled
// product would create its own separate "Amazon.com" seller row (the exact
// duplicate-seller bug fixed earlier, recurring). Give it a fixed synthetic
// identity so every such product links to the same one canonical row.
const AMAZON_SELF_SELLER_ID = "AMAZON_DIRECT";

function isAmazonItself(name) {
  return /^amazon(\.com)?\.?$/i.test(name.trim());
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
      if (name && href) {
        const sellerExternalId = extractSellerExternalId(href);
        return {
          sellerName: name,
          sellerExternalId,
          sellerUrl: sellerExternalId
            ? `https://www.amazon.com/sp?seller=${sellerExternalId}`
            : new URL(href, location.href).href,
        };
      }
    }
  }

  // Fallback: "Ships from and sold by Amazon.com" style text with no link
  const merchantText = getFirstText(["#merchant-info"]);
  if (merchantText) {
    const name = merchantText.replace(/^.*sold by\s*/i, "").trim();
    if (name) {
      return isAmazonItself(name)
        ? { sellerName: "Amazon.com", sellerExternalId: AMAZON_SELF_SELLER_ID, sellerUrl: "https://www.amazon.com" }
        : { sellerName: name, sellerExternalId: null, sellerUrl: null };
    }
  }

  // Fallback: newer PDP layout shows "Shipper / Seller" as plain text in a
  // side panel rather than a #merchant-info block at all.
  const pageText = document.body.innerText || "";
  const panelMatch =
    pageText.match(/Shipper\s*\/\s*Seller\s*\n?\s*([^\n]+)/i) ||
    pageText.match(/^Seller\s*\n\s*([^\n]+)/im);
  if (panelMatch) {
    const name = panelMatch[1].trim();
    if (name) {
      return isAmazonItself(name)
        ? { sellerName: "Amazon.com", sellerExternalId: AMAZON_SELF_SELLER_ID, sellerUrl: "https://www.amazon.com" }
        : { sellerName: name, sellerExternalId: null, sellerUrl: null };
    }
  }

  return { sellerName: null, sellerExternalId: null, sellerUrl: null };
}

async function extractProduct() {
  const asin = extractASIN(location.href);
  const seller = extractSeller();

  let { bsr, bsrCategory } = extractBSR();
  if (bsr == null) {
    await ensureDetailsExpanded();
    ({ bsr, bsrCategory } = extractBSR());
  }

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
    sellerExternalId: seller.sellerExternalId,
    sellerUrl: seller.sellerUrl,
  };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "PRODUCT_HUNTER_EXTRACT") {
    extractProduct().then(sendResponse);
    return true; // keep the message channel open for the async response
  }
});
