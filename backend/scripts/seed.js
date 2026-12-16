/* global process */
// Usage:  ADMIN_EMAIL=admin@evolvo.com ADMIN_PASSWORD='StrongPass123' npm run seed
// Creates the first admin, a starter catalogue and a welcome coupon. Safe to run twice.
import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";
import Product from "../models/Product.js";
import Coupon from "../models/Coupon.js";

const img = (id) => `https://images.unsplash.com/${id}?w=800&q=70&auto=format&fit=crop`;

const products = [
  { name: "Wireless Headphones", category: "Electronics", price: 1499, emoji: "🎧", stock: 25, image: img("photo-1505740420928-5e560c06d30e"), description: "Over-ear wireless headphones with clear sound, soft cushions and long battery life for music and online classes." },
  { name: "Bluetooth Speaker", category: "Electronics", price: 1799, emoji: "🔊", stock: 18, image: img("photo-1608043152269-423dbba4e7e1"), description: "Portable water-resistant speaker with deep bass and 12 hours of playtime." },
  { name: "Smart Fitness Band", category: "Electronics", price: 1299, emoji: "⌚", stock: 30, image: img("photo-1575311373937-040b8e1fd5b6"), description: "Track steps, heart rate and sleep with a bright display and week-long battery." },
  { name: "Power Bank 10000mAh", category: "Electronics", price: 999, emoji: "🔋", stock: 40, image: img("photo-1609091839311-d5365f9ff1c5"), description: "Slim fast-charging power bank with dual USB output." },
  { name: "Minimal Desk Lamp", category: "Study & Office", price: 899, emoji: "💡", stock: 20, image: img("photo-1507473885765-e6ed057f782c"), description: "Dimmable LED desk lamp with a clean minimal design, easy on the eyes for long study sessions." },
  { name: "Ergonomic Notebook Set", category: "Study & Office", price: 349, emoji: "📓", stock: 60, image: img("photo-1531346878377-a5be20888e57"), description: "Pack of three dotted notebooks with thick, ink-friendly paper." },
  { name: "Laptop Stand", category: "Study & Office", price: 799, emoji: "💻", stock: 22, image: img("photo-1527864550417-7fd91fc51a46"), description: "Foldable aluminium stand that lifts your laptop to eye level." },
  { name: "Everyday Backpack", category: "Fashion", price: 1199, emoji: "🎒", stock: 15, image: img("photo-1553062407-98eeb64c6a62"), description: "Spacious water-resistant backpack with a padded laptop sleeve for daily use." },
  { name: "Classic Sunglasses", category: "Fashion", price: 699, emoji: "🕶️", stock: 35, image: img("photo-1572635196237-14b3f281503f"), description: "UV-protected lightweight frames that suit every face shape." },
  { name: "Cotton Casual Cap", category: "Fashion", price: 399, emoji: "🧢", stock: 50, image: img("photo-1588850561407-ed78c282e89b"), description: "Breathable cotton cap with an adjustable strap." },
  { name: "Desk Organizer", category: "Home & Living", price: 499, emoji: "🗂️", stock: 28, image: img("photo-1544816155-12df9643f363"), description: "Multi-compartment organizer that keeps your workspace neat." },
  { name: "Ceramic Plant Pot", category: "Home & Living", price: 449, emoji: "🪴", stock: 33, image: img("photo-1485955900006-10f4d324d411"), description: "Matte ceramic pot with a drainage hole, perfect for indoor plants." },
];

const run = async () => {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not set");
  await mongoose.connect(process.env.MONGO_URI, { dbName: process.env.DB_NAME || "evolvo" });

  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    const email = ADMIN_EMAIL.trim().toLowerCase();
    const existing = await User.findOne({ email });
    if (existing) {
      if (existing.role !== "admin") {
        existing.role = "admin";
        await existing.save();
        console.log(`Promoted ${email} to admin`);
      } else {
        console.log(`Admin ${email} already exists`);
      }
    } else {
      await User.create({ name: "EVOLVO Admin", email, password: ADMIN_PASSWORD, role: "admin" });
      console.log(`Created admin ${email}`);
    }
  } else {
    console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set — skipping admin creation");
  }

  let created = 0;
  for (const product of products) {
    const result = await Product.updateOne({ name: product.name }, { $setOnInsert: product }, { upsert: true });
    if (result.upsertedCount) created += 1;
  }
  console.log(`Products: ${created} created, ${products.length - created} already present`);

  const welcome = await Coupon.updateOne(
    { code: "WELCOME10" },
    {
      $setOnInsert: {
        code: "WELCOME10",
        description: "10% off your order (up to ₹300)",
        discountType: "percentage",
        discountValue: 10,
        maxDiscount: 300,
        minOrderAmount: 499,
        perUserLimit: 1,
        startsAt: new Date(),
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      },
    },
    { upsert: true }
  );
  console.log(welcome.upsertedCount ? "Coupon WELCOME10 created" : "Coupon WELCOME10 already present");

  await mongoose.disconnect();
};

run().catch((error) => {
  console.error("Seed failed:", error.message);
  process.exit(1);
});
