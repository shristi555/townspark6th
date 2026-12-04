import { possiblePackageTypes } from "@database/typebox_types/enums_possible_values";
import { type SQL, relations, sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  isSqlite,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  tstzrange,
  tstzRangeSql,
  unique,
  uuid,
} from "../core";
import { user } from "./auth";
import {
  adminProvidedColumns,
  possiblePaymentMethodEnum,
  possiblePaymentStatusEnum,
  timeStampColumns,
  tripColumns,
} from "./utils";

export const packageTypeEnum = pgEnum("package_type", possiblePackageTypes);

const totalDaysSql: SQL = tstzRangeSql.durationDaysRaw("trip_period");

const discountPercentageSql: SQL = isSqlite
  ? sql`CASE
    WHEN discounted_price IS NOT NULL AND actual_price > 0
    THEN ROUND((CAST((actual_price - discounted_price) AS REAL) / actual_price) * 100, 2)
    ELSE NULL
  END`
  : sql`CASE
    WHEN discounted_price IS NOT NULL AND actual_price > 0
    THEN ROUND((((actual_price - discounted_price)::numeric / actual_price::numeric) * 100), 2)
    ELSE NULL
  END`;

const tripStartIdxSql: SQL = tstzRangeSql.lowerRaw("trip_period");

export const packages = pgTable(
  "packages",
  {
    ...timeStampColumns,
    ...tripColumns,
    ...adminProvidedColumns,

    id: uuid("id").primaryKey().defaultRandom().notNull(),
    totalDays: integer("total_days").notNull().generatedAlwaysAs(totalDaysSql),
    actualPrice: integer("actual_price").notNull(),
    discountedPrice: integer("discounted_price"),
    discountPercentage: real("discount_percentage").generatedAlwaysAs(discountPercentageSql),

    tripPeriod: tstzrange("trip_period").notNull(),
    discountPeriod: tstzrange("discount_period"),

    type: packageTypeEnum("type").notNull(),
  },
  (table) => [
    // common
    check("packages_actual_price_positive", sql`${table.actualPrice} > 0`),
    check("packages_discounted_price_positive", sql`${table.discountedPrice} > 0`),

    // pg only
    // index("packages_trip_start_idx").on(tripStartIdxSql),
    index("packages_trip_period_gist_idx").using("gist", table.tripPeriod),
    index("packages_discount_period_gist_idx").using("gist", table.discountPeriod),
    index("packages_name_trgm_idx").using("gin", sql`${table.name} gin_trgm_ops`),

    // sqlite only
    index("packages_name_idx").on(table.name),
  ],
);

export const packageRatings = pgTable(
  "package_rating",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),

    content: text("content"),

    id: uuid("id").primaryKey().defaultRandom(),

    packageId: uuid("package_id")
      .notNull()
      .references(() => packages.id, { onDelete: "cascade" }),

    rating: integer("rating").notNull(),

    ...timeStampColumns,
  },
  (table) => [
    index("package_rating_package_id_idx").on(table.packageId),
    index("package_rating_user_id_idx").on(table.userId),
    unique("package_rating_package_user_unique").on(table.packageId, table.userId),
  ],
);

export const packageBookings = pgTable(
  "package_bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),

    packageId: uuid("package_id")
      .notNull()
      .references(() => packages.id, { onDelete: "cascade" }),

    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),

    paymentStatus: possiblePaymentStatusEnum("payment_status").default("pending").notNull(),

    // 💡 CRITICAL: Always snapshot the price AT THE TIME OF BOOKING.
    // If the admin changes the package price tomorrow, we don't want historical
    // bookings/receipts to magically change their numbers.
    lockedPrice: integer("locked_price").notNull(),

    // Optional but highly recommended: Track how many people they are booking for
    numberOfPersons: integer("number_of_persons").default(1).notNull(),

    // store the total price too for accounting purposes
    totalPrice: integer("total_price")
      .generatedAlwaysAs(sql`"locked_price" * "number_of_persons"`)
      .notNull(),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),

    // to identify what payment method the user chose and geenrate payload accordingly
    choosedPaymentMethod: possiblePaymentMethodEnum("choosed_payment_method").notNull(),

    /**
     * The reference id for the payment gateways,
     * either pidx or the khalti transaction id or same for other providers
     *
     * keeping it direct means we can check the booking directly and verify it
     */
    paymentMethodReferenceId: text("payment_method_id").notNull(),
  },
  (table) => [
    index("package_bookings_package_id_idx").on(table.packageId),
    index("package_bookings_user_id_idx").on(table.userId),
    index("payment_method_reference_id_idx").on(table.paymentMethodReferenceId),

    check("valid_person_count", sql`${table.numberOfPersons} > 0`),
  ],
);

// We need a payment table mirroring the booking to track the actual transaction
export const packagePayments = pgTable(
  "package_payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => packageBookings.id, { onDelete: "restrict" }),

    amountPaid: integer("amount_paid").notNull(),
    paymentMethod: possiblePaymentMethodEnum("payment_method").notNull(),
    paymentStatus: possiblePaymentStatusEnum("payment_status").default("pending").notNull(),

    providerTxnId: text("payment_transaction_id").notNull(),
    providerLookupId: text("payment_lookup_id").notNull(),

    rawResponse: jsonb("raw_response").default("{}").notNull(),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("package_payments_booking_id_idx").on(table.bookingId)],
);

export const packageBookingsRelations = relations(packageBookings, ({ one, many }) => ({
  package: one(packages, {
    fields: [packageBookings.packageId],
    references: [packages.id],
  }),
  user: one(user, {
    fields: [packageBookings.userId],
    references: [user.id],
  }),
  // One booking can have one payment (or many if you handle partial payments, but usually one)
  payment: one(packagePayments, {
    fields: [packageBookings.id],
    references: [packagePayments.bookingId],
  }),
}));

export const packagePaymentsRelations = relations(packagePayments, ({ one }) => ({
  booking: one(packageBookings, {
    fields: [packagePayments.bookingId],
    references: [packageBookings.id],
  }),
}));

export const packageRelations = relations(packages, ({ many }) => ({
  ratings: many(packageRatings),
  bookings: many(packageBookings), // Added this line
}));

export const packageRatingsRelations = relations(packageRatings, ({ one }) => ({
  author: one(user, {
    fields: [packageRatings.userId],
    references: [user.id],
  }),
  package: one(packages, {
    fields: [packageRatings.packageId],
    references: [packages.id],
  }),
}));
