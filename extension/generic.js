// Runs on any non-Amazon page (manufacturer/supplier sites) so a page can be
// saved as a sourcing candidate. There's no stable ID or standard markup to
// rely on like Amazon's ASIN/price selectors — Open Graph meta tags are the
// closest thing to a universal convention, so extraction here is
// deliberately shallow; the popup lets you fill in the rest manually.

function getMeta(selectors) {
  for (const selector of selectors) {
    const content = document.querySelector(selector)?.getAttribute("content")?.trim();
    if (content) return content;
  }
  return null;
}

function extractGenericPage() {
  return {
    url: location.href,
    title: getMeta(['meta[property="og:title"]', 'meta[name="twitter:title"]']) || document.title || null,
    imageUrl: getMeta(['meta[property="og:image"]', 'meta[name="twitter:image"]']),
    siteName: getMeta(['meta[property="og:site_name"]']) || location.hostname,
  };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "PRODUCT_HUNTER_EXTRACT_GENERIC") {
    sendResponse(extractGenericPage());
  }
  return true;
});
