const scanButton = document.getElementById("scanButton");
const exportButton = document.getElementById("exportButton");
const message = document.getElementById("message");
let latestResults = [];
let latestProduct = "Shopify product";

function setMessage(text, error = false) {
  message.textContent = text;
  message.className = error ? "message error" : "message";
}

scanButton.addEventListener("click", async () => {
  scanButton.disabled = true;
  exportButton.classList.add("hidden");
  document.getElementById("summary").classList.add("hidden");
  document.getElementById("results").replaceChildren();
  setMessage("Scanning product images…");

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab.url || !/^https?:/.test(tab.url)) {
      throw new Error("Open your Shopify storefront product page before scanning.");
    }

    const settings = {
      minWidth: positiveNumber("minWidth", 1000),
      minHeight: positiveNumber("minHeight", 1000),
      maxSizeMB: positiveNumber("maxSize", 2)
    };

    const injection = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"]
    });

    const response = await chrome.tabs.sendMessage(tab.id, {
      type: "SHOPIFY_IMAGE_CHECKER_SCAN",
      settings
    });

    if (!response?.ok) throw new Error(response?.error || "Could not scan this page.");

    latestResults = response.images || [];
    latestProduct = response.productTitle || "Shopify product";

    if (!latestResults.length) {
      setMessage("No product gallery images were detected. Make sure you're on a product detail page.", true);
      return;
    }

    renderResults(latestResults, settings);
    document.getElementById("imageCount").textContent = latestResults.length;
    document.getElementById("issueCount").textContent =
      latestResults.filter(item => item.width < settings.minWidth ||
        item.height < settings.minHeight ||
        (item.sizeBytes != null && item.sizeBytes > settings.maxSizeMB * 1024 * 1024)).length;
    document.getElementById("summary").classList.remove("hidden");
    exportButton.classList.remove("hidden");
    setMessage(`Finished scanning ${latestResults.length} product image(s).`);
  } catch (error) {
    setMessage(error.message || "Something went wrong while scanning.", true);
  } finally {
    scanButton.disabled = false;
  }
});

function positiveNumber(id, fallback) {
  const value = Number(document.getElementById(id).value);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function renderResults(items, settings) {
  const container = document.getElementById("results");
  for (const item of items) {
    const lowResolution = item.width < settings.minWidth || item.height < settings.minHeight;
    const tooLarge = item.sizeBytes != null && item.sizeBytes > settings.maxSizeMB * 1024 * 1024;
    const status = lowResolution ? "Below minimum resolution" :
      tooLarge ? "File size exceeds limit" :
      item.sizeBytes == null ? "Dimensions OK · File size unavailable" : "Within your limits";
    const statusClass = lowResolution ? "bad" : tooLarge ? "warn" :
      item.sizeBytes == null ? "warn" : "good";

    const card = document.createElement("article");
    card.className = "result";

    const image = document.createElement("img");
    image.src = item.url;
    image.alt = "";

    const details = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = item.alt || item.filename || "Product image";
    const meta = document.createElement("div");
    meta.className = "meta";
    meta.textContent = `${item.width} × ${item.height} px · ${item.format} · ${formatBytes(item.sizeBytes)}`;
    const statusEl = document.createElement("div");
    statusEl.className = `status ${statusClass}`;
    statusEl.textContent = status;

    details.append(title, meta, statusEl);
    card.append(image, details);
    container.append(card);
  }
}

function formatBytes(bytes) {
  if (bytes == null) return "Size unavailable";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

exportButton.addEventListener("click", () => {
  if (!latestResults.length) return;
  const headers = ["Product", "Alt text", "Image URL", "Width px", "Height px", "Format", "File size bytes"];
  const rows = latestResults.map(item => [
    latestProduct, item.alt, item.url, item.width, item.height, item.format, item.sizeBytes ?? ""
  ]);
  const csv = [headers, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "shopify-product-image-report.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

function csvCell(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}
