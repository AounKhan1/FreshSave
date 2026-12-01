import {
  pgSchema, serial, integer, text, timestamp, boolean, numeric, jsonb, primaryKey, index, uniqueIndex, customType,
} from "drizzle-orm/pg-core";

/** All FreshSave tables live in their own Postgres schema so they never collide with other apps sharing the database. */
export const fs = pgSchema("freshsave");

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

export const roleEnum = fs.enum("role", ["customer", "bakery", "admin"]);
export const userStatusEnum = fs.enum("user_status", ["active", "suspended"]);
export const bakeryStatusEnum = fs.enum("bakery_status", ["pending", "approved", "rejected", "suspended"]);
export const productStatusEnum = fs.enum("product_status", ["active", "hidden", "removed"]);
export const orderStatusEnum = fs.enum("order_status", ["pending", "confirmed", "ready", "completed", "cancelled"]);
export const paymentMethodEnum = fs.enum("payment_method", ["cash", "card"]);
export const paymentStatusEnum = fs.enum("payment_status", ["unpaid", "paid", "refunded"]);

export const users = fs.table("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  phone: text("phone"),
  city: text("city"),
  role: roleEnum("role").notNull().default("customer"),
  status: userStatusEnum("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [uniqueIndex("users_email_idx").on(t.email)]);

export const sessions = fs.table("sessions", {
  id: text("id").primaryKey(), // sha256 of the cookie token
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, t => [index("sessions_user_idx").on(t.userId)]);

export const bakeries = fs.table("bakeries", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  tagline: text("tagline").notNull().default(""),
  description: text("description").notNull().default(""),
  city: text("city").notNull(),
  area: text("area").notNull(),
  address: text("address").notNull(),
  phone: text("phone").notNull(),
  pickupStart: text("pickup_start").notNull().default("17:00"),
  pickupEnd: text("pickup_end").notNull().default("23:00"),
  coverImage: text("cover_image"),
  rating: numeric("rating", { precision: 2, scale: 1 }).notNull().default("0"),
  ratingCount: integer("rating_count").notNull().default(0),
  status: bakeryStatusEnum("status").notNull().default("pending"),
  featured: boolean("featured").notNull().default(false),
  rejectionReason: text("rejection_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [uniqueIndex("bakeries_slug_idx").on(t.slug), index("bakeries_owner_idx").on(t.ownerId)]);

export const categories = fs.table("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  sort: integer("sort").notNull().default(0),
  active: boolean("active").notNull().default(true),
}, t => [uniqueIndex("categories_slug_idx").on(t.slug)]);

export const products = fs.table("products", {
  id: serial("id").primaryKey(),
  bakeryId: integer("bakery_id").notNull().references(() => bakeries.id, { onDelete: "cascade" }),
  categoryId: integer("category_id").notNull().references(() => categories.id),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  imageUrl: text("image_url"),
  originalPrice: integer("original_price").notNull(),
  discountPrice: integer("discount_price").notNull(),
  quantity: integer("quantity").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  status: productStatusEnum("status").notNull().default("active"),
  isDemo: boolean("is_demo").notNull().default(false),
  soldCount: integer("sold_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [
  index("products_bakery_idx").on(t.bakeryId),
  index("products_expiry_idx").on(t.expiresAt),
  index("products_category_idx").on(t.categoryId),
]);

export const images = fs.table("images", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  mime: text("mime").notNull(),
  data: bytea("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const orders = fs.table("orders", {
  id: serial("id").primaryKey(),
  code: text("code").notNull(),
  customerId: integer("customer_id").notNull().references(() => users.id),
  bakeryId: integer("bakery_id").notNull().references(() => bakeries.id),
  status: orderStatusEnum("status").notNull().default("pending"),
  paymentMethod: paymentMethodEnum("payment_method").notNull(),
  paymentStatus: paymentStatusEnum("payment_status").notNull().default("unpaid"),
  paymentRef: text("payment_ref"),
  subtotal: integer("subtotal").notNull(),
  originalTotal: integer("original_total").notNull(),
  platformDiscount: integer("platform_discount").notNull().default(0),
  total: integer("total").notNull(),
  pickupName: text("pickup_name").notNull(),
  pickupPhone: text("pickup_phone").notNull(),
  note: text("note"),
  cancelReason: text("cancel_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [
  uniqueIndex("orders_code_idx").on(t.code),
  index("orders_customer_idx").on(t.customerId),
  index("orders_bakery_idx").on(t.bakeryId),
]);

export const orderItems = fs.table("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  imageUrl: text("image_url"),
  unitPrice: integer("unit_price").notNull(),
  originalPrice: integer("original_price").notNull(),
  quantity: integer("quantity").notNull(),
}, t => [index("order_items_order_idx").on(t.orderId)]);

export const favourites = fs.table("favourites", {
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [primaryKey({ columns: [t.userId, t.productId] })]);

export const settings = fs.table("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type Bakery = typeof bakeries.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Order = typeof orders.$inferSelect;
