# Printreve storefront implementation

## Changes

- Fixed the storefront to dark mode, improved text and surface contrast, and added reduced-motion support and lightweight scroll transitions.
- Added logo-led entry points, a Team / Corporate catalog filter based on existing product names and usage fields, and searchable help.
- Added a front/back 2D placement illustration alongside the existing 3D studio. Added artwork cropping, edge-background removal, layer controls, size and resolution guidance, and cart editing.
- Shared catalog pricing and size validation across ordering, the product page, the studio and the bulk desk. Preserved structured choices in cart, quote and order data.
- Added versioned proof publishing and customer approval or revision requests. Order access uses account ownership or a private guest link.
- Added automated regression tests and local fonts for offline builds.

## Verification

- `npm test` passed all 8 tests. Node emitted experimental type-stripping and module-detection warnings.
- `npx tsc --noEmit --incremental false` passed.
- `node node_modules/next/dist/bin/next build --webpack` passed, including all 45 static pages. The build ran outside the restricted sandbox to allow Next.js worker processes.
- `git diff --check` passed.
- In the local browser, checked the dark home page, studio front/back controls, mixed-size controls, mobile layout and keyboard interaction with FAQ search and expansion. No real orders or quotes were submitted.
- Automated tests cover upload validation, crop and background removal, mixed sizes and stock, tier pricing and shipping, preview transforms and delayed image loading, proof responses, and cart/quote state serialization.

## Assumptions and remaining verification

- The local browser did not receive usable catalog prices. Live catalog, stock, storage, authenticated save/reload, quote persistence, payment and proof publishing still need integration testing against a configured staging environment.
- Print boundaries are relative to the existing garment models. Physical print-area calibration was unavailable. Intended dimensions and DPI use the customer's entered print width and source image dimensions.
- Existing pricing surcharges and shipping rules are retained. Taxes are not calculated separately. Delivery dates, proof turnaround and product-specific measurements require business confirmation.
- PDF artwork is retained for review and cannot be edited in the browser preview. Background removal handles edge-connected, similar colours.
- Guest proof access is provided by the private link shown after checkout. Automated proof notification delivery was not verified.
- The Team / Corporate filter uses existing catalog metadata. It may be empty if the catalog has no matching products.
- Local fonts use Geist and a system serif fallback. No deployment or real order submission was performed.

## Changed files
- package.json
- src/app/account/orders/[id]/page.tsx
- src/app/admin/page.tsx
- src/app/api/bulk-quotes/route.ts
- src/app/api/cart/route.ts
- src/app/api/cart/validate/route.ts
- src/app/api/orders/[id]/artwork/route.ts
- src/app/api/orders/[id]/route.ts
- src/app/api/orders/route.ts
- src/app/api/upload-artwork/route.ts
- src/app/bulk-orders/page.tsx
- src/app/cart/page.tsx
- src/app/globals.css
- src/app/layout.tsx
- src/app/preview/[orderId]/page.tsx
- src/app/products/[slug]/page.tsx
- src/app/shop/page.tsx
- src/components/cart/CartDrawer.tsx
- src/components/cart/CheckoutModal.tsx
- src/components/catalog/ProductCard.tsx
- src/components/home/HomeStorefront.tsx
- src/components/landing/DtfFaq.tsx
- src/components/layout/Footer.tsx
- src/components/pricing/BulkPriceCalculator.tsx
- src/components/studio/CustomStudio.tsx
- src/components/studio/ThreeGarmentCanvas.tsx
- src/components/studio/garments/printAreas.ts
- src/components/studio/utils/textureGenerator.ts
- src/context/CartContext.tsx
- src/context/ThemeContext.tsx
- src/lib/auth-server.ts
- src/lib/pricing.ts
- src/types/index.ts
- public/fonts/geist-latin-ext.woff2
- public/fonts/geist-latin.woff2
- public/fonts/geist-mono-latin-ext.woff2
- public/fonts/geist-mono-latin.woff2
- src/app/api/orders/[id]/proof/route.ts
- src/components/admin/ProofPublisher.tsx
- src/components/catalog/HelpFaq.tsx
- src/components/studio/ArtworkEditor.tsx
- src/components/studio/QuickPreview.tsx
- src/lib/artwork.ts
- src/lib/cart-edit.ts
- src/lib/catalog-order.ts
- src/lib/proof-state.ts
- src/lib/quote-metadata.ts
- src/lib/size-validation.ts
- src/lib/studio-preview.ts
- tests/storefront.test.mjs
