import { largePhotos, photoUrl } from '../uploads/cloudinary.js';

const target = (d) => (d.targetId ? { type: d.targetType, id: String(d.targetId) } : null);

/** One card for both placements. A paid or business promotion always says so. */
export const toPromotionCard = (d, config) => ({
  id: String(d._id),
  placement: d.placement,
  title: d.title,
  subtitle: d.subtitle,
  code: d.code,
  originalPrice: d.originalPrice ?? null,
  offerPrice: d.offerPrice ?? null,
  discountPercent: d.discountPercent ?? null,
  tag: d.sponsored ? 'Sponsored' : d.tag,
  sponsored: d.sponsored,
  tone: d.tone,
  module: d.module,
  target: target(d),
  endsAt: d.endsAt,
  status: d.status,
  imageUrl: photoUrl(config, d.photoIds[0], { width: 240, height: 240 }),
});

export const toPromotion = (d, config, targetPage) => ({
  ...toPromotionCard(d, config),
  status: undefined,
  code: d.code ?? null,
  startsAt: d.startsAt,
  description: d.description ?? null,
  businessName: d.businessName ?? null,
  locality: d.locality ?? null,
  address: d.address ?? null,
  phone: d.phone ?? null,
  link: d.link ?? null,
  ctaText: d.ctaText ?? null,
  photos: largePhotos(config, d.photoIds),
  /** What it is for, when people can open it; null means the promotion is not shown. */
  targetName: targetPage?.name ?? null,
});
