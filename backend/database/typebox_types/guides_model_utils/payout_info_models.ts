import { type Static, t } from "elysia";
import { fileInsert, fileSelect } from "../utility_types";

function optionalFileSelect(description?: string) {
  return t.Optional(
    fileSelect(description ?? "The file, (optional, if not given then no file is available)"),
  );
}

function optionalFileInsert(description?: string) {
  return t.Optional(
    fileInsert(description ?? "The file, (optional, if not given then no file is available)"),
  );
}

export const baseGuidePayoutInfoSchema = t.Object({
  bankName: t.String({
    description: "The name of the bank where the guide has an account",
  }),
  accountNumber: t.String({
    description: "The account number of the guide's bank account",
  }),
  accountHolderName: t.String({
    description: "The name of the account holder",
  }),
});

export type GuidePayoutInfo = Static<typeof baseGuidePayoutInfoSchema>;

export const guidePayoutInfoInsertSchema = t.Object({
  ...baseGuidePayoutInfoSchema.properties,
  paymentQrCode: optionalFileInsert(
    "The QR code for payment, (optional, if not given then no QR code is available)",
  ),
});
export type GuidePayoutInfoInsert = Static<typeof guidePayoutInfoInsertSchema>;

export const guidePayoutInfoSelectSchema = t.Object({
  ...baseGuidePayoutInfoSchema.properties,
  paymentQrCode: optionalFileSelect(
    "The QR code for payment, (optional, if not given then no QR code is available)",
  ),
});
export type GuidePayoutInfoSelect = Static<typeof guidePayoutInfoSelectSchema>;

export const guidePayoutInfoUpdateSchema = t.Object({
  ...baseGuidePayoutInfoSchema.properties,
  paymentQrCode: optionalFileInsert(
    "The QR code for payment, (optional, if not given then no QR code is available)",
  ),
});

export type GuidePayoutInfoUpdate = Static<typeof guidePayoutInfoUpdateSchema>;
