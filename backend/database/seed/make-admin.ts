import { user } from "@database/tables";
import { db } from "@orm/client";
import { eq, sql } from "drizzle-orm";

import type { PossibleAuthRole } from "@/auth/user_class";

async function makeAdmin(email: string) {
	const condition = eq(user.email, email);
	const [row] = await db
		.select({ _: sql`1` })
		.from(user)
		.where(condition)
		.limit(1);

	if (!row) {
		console.error(`The user with email ${email} does not exist`);
		process.exit();
	}

	const newRole: PossibleAuthRole = "admin";

	await db
		.update(user)
		.set({
			role: newRole,
		})
		.where(condition);

	console.log(`Successfully made the user ${email} as an admin`);
}
const email = prompt("What is your email?");
if (!email) {
	console.error(`The email should not be empty`);
	process.exit();
}

await makeAdmin(email);
process.exit();
