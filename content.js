(() => {
  if (window.__shopifyImageCheckerInstalled) return;
  window.__shopifyImageCheckerInstalled = true;

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request?.type !== "SHOPIFY_IMAGE_CHECKER_SCAN") return;
    scanProductImages(request.settings || {})
      .then(result => sendResponse({ ok: true, ...result }))
      .catch(error => sendResponse({ ok: false, error: error.message || "Scan failed." }));
    return true;
  });

  async function scanProductImages(settings) {
    const productTitle = getProductTitle();
    const candidates = collectProductImages();

    if (!candidates.length) {
      return { productTitle, images: [] };
    }

    const unique = new Map();
    for (const img of candidates) {
      const url = normalizeImageUrl(img.currentSrc || img.src || img.getAttribute("data-src"));
      if (!url || unique.has(url)) continue;
      if (!img.complete) {
        await waitForImage(img);
      }
      const width = img.naturalWidth || 0;
      const height = img.naturalHeight || 0;
      if (!width || !height) continue;

      unique.set(url, {
        url,
        alt: img.alt || "",
        filename: getFilename(url),
        width,
        height,
        format: detectFormat(url, img.currentSrc || img.src),
        sizeBytes: null
      });
    }

    const images = [...unique.values()];
    await Promise.all(images.map(async item => {
      const metadata = await getFileMetadata(item.url);
      item.sizeBytes = metadata.sizeBytes;
      if (metadata.format) item.format = metadata.format;
    }));

    return { productTitle, images };
  }

  function collectProductImages() {
    const selectors = [
      "media-gallery img",
      ".product__media img",
      ".product__media-item img",
      ".product-media-container img",
      ".product-single__media img",
      ".product-single__photos img",
      ".product-images img",
      ".product__images img",
      "[data-media-id] img",
      "[data-product-media] img",
      "product-gallery img"
    ];

    const found = new Set();
    for (const selector of selectors) {
      document.querySelectorAll(selector).forEach(img => {
        if (isUsableProductImage(img)) found.add(img);
      });
    }

    // Fallback for themes with non-standard gallery markup: only consider
    // substantial Shopify CDN images in the main content area.
    if (!found.size) {
      const main = document.querySelector("main") || document.body;
      main.querySelectorAll("img").forEach(img => {
        const src = img.currentSrc || img.src || "";
        const rect = img.getBoundingClientRect();
        const shopifyImage = /cdn\.shopify\.com|shopifycdn\.(com|net)|myshopify\.com/i.test(src);
        if (shopifyImage && rect.width >= 100 && rect.height >= 100 && isUsableProductImage(img)) {
          found.add(img);
        }
      });
    }

    return [...found];
  }

  function isUsableProductImage(img) {
    if (!(img instanceof HTMLImageElement)) return false;
    const src = img.currentSrc || img.src || img.getAttribute("data-src") || "";
    if (!src || src.startsWith("data:")) return false;
    const rect = img.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) return false;
    if (img.closest("header, footer, nav, aside, .recommendations, .related-products, .product-recommendations")) return false;
    return true;
  }

  function getProductTitle() {
    const selectors = [
      "h1.product__title", "h1.product-single__title",
      ".product__title h1", "main h1", "h1"
    ];
    for (const selector of selectors) {
      const value = document.querySelector(selector)?.textContent?.trim();
      if (value) return value;
    }
    return document.title || "Shopify product";
  }

  function normalizeImageUrl(raw) {
    if (!raw) return "";
    try {
      const url = new URL(raw, location.href);
      url.hash = "";
      // Keep Shopify image transformation parameters: they can affect the
      // delivered image's actual resolution and file size.
      return url.href;
    } catch {
      return "";
    }
  }

  function waitForImage(img) {
    return new Promise(resolve => {
      const timer = setTimeout(resolve, 2500);
      img.addEventListener("load", () => { clearTimeout(timer); resolve(); }, { once: true });
      img.addEventListener("error", () => { clearTimeout(timer); resolve(); }, { once: true });
    });
  }

  async function getFileMetadata(url) {
    try {
      const response = await fetch(url, { method: "HEAD", credentials: "omit" });
      if (!response.ok) return { sizeBytes: null, format: null };
      const length = response.headers.get("content-length");
      const contentType = response.headers.get("content-type") || "";
      const mimeFormat = ({
        "image/jpeg": "JPEG",
        "image/png": "PNG",
        "image/webp": "WEBP",
        "image/avif": "AVIF",
        "image/gif": "GIF",
        "image/svg+xml": "SVG"
      })[contentType.split(";")[0].trim().toLowerCase()] || null;
      return {
        sizeBytes: length ? Number(length) : null,
        format: mimeFormat
      };
    } catch {
      return { sizeBytes: null, format: null };
    }
  }

  function detectFormat(url, currentSrc) {
    const fromUrl = (url || "").split("?")[0].match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase();
    if (fromUrl && ["jpg", "jpeg", "png", "webp", "gif", "avif", "svg"].includes(fromUrl)) {
      return fromUrl === "jpg" ? "JPEG" : fromUrl.toUpperCase();
    }
    // Shopify CDN may negotiate WebP/AVIF without an extension.
    const type = document.querySelector(`img[src="${CSS.escape(currentSrc || "")}"]`)?.getAttribute("type");
    return type ? type.toUpperCase() : "Unknown";
  }

  function getFilename(url) {
    try {
      return decodeURIComponent(new URL(url).pathname.split("/").pop() || "image");
    } catch {
      return "image";
    }
  }
})();