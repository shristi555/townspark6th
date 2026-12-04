import { db } from "@database/db";
import { user } from "@database/tables";
import { eq } from "drizzle-orm";

// useful to delete a user by email in tests so that we can clean up after tests
export async function deleteUserByEmail(email: string): Promise<void> {
  const condition = eq(user.email, email);

  // the cascade constraint will auto delete everything else too
  await db.delete(user).where(condition);
  //   console.log(`Deleted user with email: ${email}`);
}

// ensures that the user email is available
// and deletes it if it exists, so that we can create a new user with the same email
export async function ensureUserEmailAvailable(email: string): Promise<void> {
  const condition = eq(user.email, email);
  const existingUser = await db.query.user.findFirst({
    where: condition,
  });

  if (existingUser) {
    await db.delete(user).where(condition);
    //   console.log(`Deleted existing user with email: ${email}`);
  }
}
