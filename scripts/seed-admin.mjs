/**
 * One-time CLI bootstrap script to create or update the initial SUPERADMIN user.
 *
 * Usage:
 *   MONGODB_URI="..." SEED_ADMIN_NAME="..." SEED_ADMIN_EMAIL="..." SEED_ADMIN_PASSWORD="..." node scripts/seed-admin.mjs
 *
 * Never hardcodes credentials. Safe to run multiple times (idempotent upsert).
 */

import dns from "node:dns";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const uri = process.env.MONGODB_URI?.trim();
const name = process.env.SEED_ADMIN_NAME?.trim() || "Pal Medical Superadmin";
const email = process.env.SEED_ADMIN_EMAIL?.trim()?.toLowerCase();
const password = process.env.SEED_ADMIN_PASSWORD;

if (!uri || !email || !password) {
  console.error(
    "Missing required environment variables: MONGODB_URI, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD."
  );
  process.exit(1);
}

if (password.length < 8) {
  console.error("SEED_ADMIN_PASSWORD must be at least 8 characters long.");
  process.exit(1);
}

const AdminUserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    role: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "adminUsers" }
);

const AdminUser =
  mongoose.models.AdminUser || mongoose.model("AdminUser", AdminUserSchema);

async function main() {
  try {
    await mongoose.connect(uri);
  } catch (err) {
    if (err?.code === "ECONNREFUSED" && err?.syscall === "querySrv") {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
      await mongoose.connect(uri);
    } else {
      throw err;
    }
  }
  const passwordHash = await bcrypt.hash(password, 12);

  await AdminUser.findOneAndUpdate(
    { email },
    {
      name,
      email,
      passwordHash,
      role: "SUPERADMIN",
      isActive: true,
    },
    { upsert: true, new: true }
  );

  console.log(`SUPERADMIN account ready for: ${email}`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
