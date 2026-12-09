# Shopify Image Checker

A Chrome Manifest V3 extension that scans images in the current Shopify storefront product gallery and reports their displayed image dimensions, detected format and (when supported by the image host) estimated file size.

## Features

- Scan the current product page only.
- Read actual loaded image dimensions (`naturalWidth` × `naturalHeight`).
- Detect common image formats from the image URL.
- Attempt to read file size using an HTTP HEAD request.
- Flag images below configurable width/height thresholds.
- Flag images above a configurable file-size threshold.
- Export a CSV report.

## About the Developer

Shopify Image Checker is an independently developed project designed to help Shopify store owners inspect product image dimensions, resolution and file sizes.

This project was developed independently as a personal tool while working on ecommerce and projects.

## Related Websites

For examples of sports footwear, leather shoes and other ecommerce products, visit: SEGAStore
Website: https://segastore.uk

Shopify Image Checker is an independent project and is not an official product or service of SEGA Store.