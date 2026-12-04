import { type Static, t } from "elysia";
import { possibleGuideApplicationDocumentTypes } from "../enums_possible_values";
import { fileInsert, fileSelect } from "../utility_types";

export const baseGuideDocumentSchema = t.Object({
  approvalLetterNumber: t.String({
    description:
      "The number in the Guide approval letter by National tourism board, (to be a official guide it is needed in nepal)",
    error: "Approval letter number is required",
  }),
  phoneNumber: t.String({
    description:
      "The phone number of the guide, (we will contact you on this number for any queries)",
  }),

  documentType: t.UnionEnum(possibleGuideApplicationDocumentTypes, {
    description: "The type of document submitted for application",
  }),
});

export type BaseGuideDocument = Static<typeof baseGuideDocumentSchema>;

export const guideDocumentInsertSchema = t.Object({
  ...baseGuideDocumentSchema.properties,
  approvalLetter: fileInsert("Image File of the approval letter, "),
  document: fileInsert(
    "The document  image file, (Must match the type, if driving liscense is told and NID is given it is auto rejected )",
  ),
  selfie: fileInsert("The selfie of the guide taken recently"),
});
export type GuideDocumentInsert = Static<typeof guideDocumentInsertSchema>;

export const guideDocumentSelectSchema = t.Object({
  ...baseGuideDocumentSchema.properties,

  approvalLetter: fileSelect("of the approval letter given during application"),
  document: fileSelect("of the Id document given during application"),
  selfie: fileSelect("of the selfie of the guide given during application"),
});
export type GuideDocumentSelect = Static<typeof guideDocumentSelectSchema>;

// once applied cannot update the document
export const guideDocumentUpdateSchema = t.Object(
  {},
  {
    description: "The guide document cannot be updated, you must wait to be rejected and reapply",
  },
);
export type GuideDocumentUpdate = Static<typeof guideDocumentUpdateSchema>;
