import pool from "../src/config/db";
import { createUser } from "../src/models/userModel";
import {
  saveResetToken,
  findUserByResetToken,
  updateUserPassword,
} from "../src/models/userModel";
import crypto from "crypto";

const verifyFlow = async () => {
  try {
    console.log("Starting verification...");

    const testEmail = `test_${Date.now()}@example.com`;
    const testPassword = "password123";
    const newPassword = "newpassword456";

    // 1. Create a test user
    console.log(`Creating user ${testEmail}...`);
    // We can pass a dummy hash since we are not testing login via API here, just model logic
    // but better to be consistent if possible, though bcrypt is not imported here.
    // Let's just use a dummy string for initial hash.
    const user = await createUser("Test User", testEmail, "initial_hash");
    console.log("User created:", user.id);

    // 2. Simulate requesting forgot password (saving token)
    console.log("Simulating forgot password...");
    const token = crypto.randomBytes(20).toString("hex");
    const expires = new Date(Date.now() + 3600000); // 1 hour
    await saveResetToken(testEmail, token, expires);
    console.log("Token saved.");

    // 3. Verify token retrieval
    console.log("Verifying token...");
    const userWithToken = await findUserByResetToken(token);
    if (!userWithToken || userWithToken.email !== testEmail) {
      throw new Error(
        "Token verification failed! User not found or email mismatch.",
      );
    }
    console.log("Token verified successfully.");

    // 4. Simulate resetting password
    console.log("Reseting password...");
    await updateUserPassword(userWithToken.id, "new_hashed_password");
    console.log("Password updated.");

    // 5. Verify token is cleared
    const userAfterReset = await findUserByResetToken(token);
    if (userAfterReset) {
      throw new Error("Token was not cleared after reset!");
    }
    console.log("Token cleared successfully.");

    // Cleanup
    await pool.query("DELETE FROM users WHERE email = $1", [testEmail]);
    console.log("Cleanup done.");

    console.log("Verification PASSED!");
    process.exit(0);
  } catch (error) {
    console.error("Verification FAILED:", error);
    process.exit(1);
  }
};

verifyFlow();
