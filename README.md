# Shopify Image Checker

A Chrome Manifest V3 extension that scans images in the product gallery of the current Shopify storefront page when the user starts a scan. It reports image dimensions, a detected image format and, when the image host permits it, the file size.

## Features

- Scan the current product page on a supported Shopify storefront.
- Read loaded image dimensions (`naturalWidth` × `naturalHeight`).
- Detect common image formats from the image URL or available response headers.
- Attempt to retrieve image file size using an HTTP `HEAD` request.
- Flag images below the selected minimum width or height.
- Flag images above the selected maximum file-size threshold.
- Export the scan results as a CSV file using the browser's standard download handling.

## Permissions

The extension requests only the following Chrome permission:

- **`scripting`** — used by `popup.js` to inject `content.js` into the current tab after the user clicks **Scan Product Images**. The injected script reads product-gallery image information and responds to the scan request.

The declared `host_permissions` are used to support the supported storefront pages and requests for image metadata from Shopify image hosts. See `manifest.json` for the exact host list.

## Privacy

A scan starts only when the user clicks the scan button. The extension processes scan results locally in the browser. It does not send scan results to the developer or operate an analytics or advertising service. Image file-size checks may send an HTTP `HEAD` request to the server hosting each image; availability depends on that host's response and cross-origin rules.

For details, see [`privacy_policy.html`](privacy_policy.html).

## About the Developer

Shopify Image Checker is an independently developed utility for inspecting product image dimensions, formats and file sizes.

## Related Website

For examples of ecommerce products, visit [SEGAStore](https://segastore.uk/).

Shopify Image Checker is an independent project and is not an official product or service of SEGA Store. It is not affiliated with, endorsed by, or officially maintained by Shopify or SEGA Store.
