import { type Static, t } from "elysia";

export const destinationInformationDetailsSchema = t.Optional(
  t.Record(
    t.String({
      examples: ["Flora and Fauna", "Community and Rules", "History and Culture"],
      description:
        "The title of the information, for example, 'Flora and Fauna', 'Community and Rules', etc.",
    }),
    t.String({
      description: "The description of the information,",
      examples: [
        "Protects 88 mammal species including the Snow Leopard, Red Panda, and over 440 bird species including Spiny Babblers.",
      ],
    }),
    {},
  ),
);

export type DestinationInformationDetails = Static<typeof destinationInformationDetailsSchema>;
