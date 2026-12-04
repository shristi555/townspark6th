export const possiblePackageTypes = ["destination", "activity"] as const;
export type PackageType = (typeof possiblePackageTypes)[number];

export const possiblePostTypes = ["story", "photo"] as const;
export type PostType = (typeof possiblePostTypes)[number];

export const possibleGuideApplicationDocumentTypes = [
  "citizenship",
  "passport",
  "driving_license",
  "national_id",
] as const;
export type GuideApplicationDocumentType = (typeof possibleGuideApplicationDocumentTypes)[number];

export const possibleGuideAvailabilityStatus = ["available", "unavailable"] as const;
export type GuideAvailabilityStatus = (typeof possibleGuideAvailabilityStatus)[number];

export const possibleGuideApplicationStatus = [
  "notApplied",
  "suspended",
  "pending",
  "approved",
  "rejected",
] as const;
export type GuideApplicationStatus = (typeof possibleGuideApplicationStatus)[number];

export const possiblePaymentMethods = ["esewa", "khalti"] as const;
export type PaymentMethod = (typeof possiblePaymentMethods)[number];

export const possiblePaymentStatus = [
  "pending",
  "paid",
  "failed",
  "cancelled",
  "expired",
  "refund_requested",
  "refunded",
] as const;

export type PaymentStatus = (typeof possiblePaymentStatus)[number];

export const possiblePayoutStatus = [
  "pending",
  "released",
  "cancelled",
  "negative_offset",
] as const;
export type PayoutStatus = (typeof possiblePayoutStatus)[number];
