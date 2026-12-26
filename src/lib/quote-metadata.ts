/** Keep the structured specification alongside the existing quote notes format. */
export function quoteMetadata(body: Record<string, any>, verifiedUserId?: string | null) {
  const metadata: Record<string, unknown> = {};
  for (const key of ['productId','sizeRows','sizeBreakdown','artworkUrl','designConfig','targetDeliveryDate','printTechnique','printPosition']) {
    if (body[key] != null) metadata[key] = body[key];
  }
  if (body.estimatedPrice != null) metadata.estimatedPrice = body.estimatedPrice;
  if (verifiedUserId) metadata.userId = verifiedUserId;
  return metadata;
}
