import { type Static, t } from "elysia";

export const baseDayWiseScheduleSchema = t.Object({
	day: t.Number({
		description: "The day number in the destination trip, like day 1, day 2, etc.",
		error: "This Day must be given and be a positive number",
		minimum: 1,
	}),
	title: t.String({
		description:
			"The title of the day-wise schedule, like 'Arrival in Kathmandu', 'Trekking to Everest Base Camp', etc.",
		minLength: 5,
		error: "This Title must be given and be at least 5 characters long",
		examples: ["Arrival in Kathmandu", "Trekking to Everest Base Camp"],
	}),
	description: t.String({
		description: "The more detailed description of the day-wise schedule.",
		minLength: 10,
		error: "This Description must be given and be at least 10 characters long",
		examples: [
			"Arrive in Kathmandu and transfer to the hotel. Rest and prepare for the trek.",
			"Trek to Everest Base Camp, passing through beautiful landscapes and villages.",
		],
	}),
	altitude: t.Optional(
		t.Number({
			description:
				"The altitude of the location for the day-wise schedule, if given will be used for the altitude chart.",
			error: "This Altitude must be a positive number if given",
			minimum: 0,
		}),
	),
});

export type BaseDayWiseSchedule = Static<typeof baseDayWiseScheduleSchema>;

export const dayWiseScheduleSchema = t.Array(baseDayWiseScheduleSchema, {
	description: "The day-wise schedule of the trip to the destination",
});

export type DayWiseSchedule = Static<typeof dayWiseScheduleSchema>;
