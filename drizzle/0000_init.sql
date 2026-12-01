CREATE SCHEMA "freshsave";
--> statement-breakpoint
CREATE TYPE "freshsave"."bakery_status" AS ENUM('pending', 'approved', 'rejected', 'suspended');--> statement-breakpoint
CREATE TYPE "freshsave"."order_status" AS ENUM('pending', 'confirmed', 'ready', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "freshsave"."payment_method" AS ENUM('cash', 'card');--> statement-breakpoint
CREATE TYPE "freshsave"."payment_status" AS ENUM('unpaid', 'paid', 'refunded');--> statement-breakpoint
CREATE TYPE "freshsave"."product_status" AS ENUM('active', 'hidden', 'removed');--> statement-breakpoint
CREATE TYPE "freshsave"."role" AS ENUM('customer', 'bakery', 'admin');--> statement-breakpoint
CREATE TYPE "freshsave"."user_status" AS ENUM('active', 'suspended');--> statement-breakpoint
CREATE TABLE "freshsave"."bakeries" (
	"id" serial PRIMARY KEY NOT NULL,
	"owner_id" integer NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"tagline" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"city" text NOT NULL,
	"area" text NOT NULL,
	"address" text NOT NULL,
	"phone" text NOT NULL,
	"pickup_start" text DEFAULT '17:00' NOT NULL,
	"pickup_end" text DEFAULT '23:00' NOT NULL,
	"cover_image" text,
	"rating" numeric(2, 1) DEFAULT '0' NOT NULL,
	"rating_count" integer DEFAULT 0 NOT NULL,
	"status" "freshsave"."bakery_status" DEFAULT 'pending' NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"rejection_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "freshsave"."categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "freshsave"."favourites" (
	"user_id" integer NOT NULL,
	"product_id" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "favourites_user_id_product_id_pk" PRIMARY KEY("user_id","product_id")
);
--> statement-breakpoint
CREATE TABLE "freshsave"."images" (
	"id" serial PRIMARY KEY NOT NULL,
	"owner_id" integer NOT NULL,
	"mime" text NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "freshsave"."order_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_id" integer NOT NULL,
	"product_id" integer,
	"name" text NOT NULL,
	"image_url" text,
	"unit_price" integer NOT NULL,
	"original_price" integer NOT NULL,
	"quantity" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "freshsave"."orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"customer_id" integer NOT NULL,
	"bakery_id" integer NOT NULL,
	"status" "freshsave"."order_status" DEFAULT 'pending' NOT NULL,
	"payment_method" "freshsave"."payment_method" NOT NULL,
	"payment_status" "freshsave"."payment_status" DEFAULT 'unpaid' NOT NULL,
	"payment_ref" text,
	"subtotal" integer NOT NULL,
	"original_total" integer NOT NULL,
	"platform_discount" integer DEFAULT 0 NOT NULL,
	"total" integer NOT NULL,
	"pickup_name" text NOT NULL,
	"pickup_phone" text NOT NULL,
	"note" text,
	"cancel_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "freshsave"."products" (
	"id" serial PRIMARY KEY NOT NULL,
	"bakery_id" integer NOT NULL,
	"category_id" integer NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"image_url" text,
	"original_price" integer NOT NULL,
	"discount_price" integer NOT NULL,
	"quantity" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"status" "freshsave"."product_status" DEFAULT 'active' NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"sold_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "freshsave"."sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "freshsave"."settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "freshsave"."users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"name" text NOT NULL,
	"phone" text,
	"city" text,
	"role" "freshsave"."role" DEFAULT 'customer' NOT NULL,
	"status" "freshsave"."user_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "freshsave"."bakeries" ADD CONSTRAINT "bakeries_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "freshsave"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freshsave"."favourites" ADD CONSTRAINT "favourites_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "freshsave"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freshsave"."favourites" ADD CONSTRAINT "favourites_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "freshsave"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freshsave"."images" ADD CONSTRAINT "images_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "freshsave"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freshsave"."order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "freshsave"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freshsave"."order_items" ADD CONSTRAINT "order_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "freshsave"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freshsave"."orders" ADD CONSTRAINT "orders_customer_id_users_id_fk" FOREIGN KEY ("customer_id") REFERENCES "freshsave"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freshsave"."orders" ADD CONSTRAINT "orders_bakery_id_bakeries_id_fk" FOREIGN KEY ("bakery_id") REFERENCES "freshsave"."bakeries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freshsave"."products" ADD CONSTRAINT "products_bakery_id_bakeries_id_fk" FOREIGN KEY ("bakery_id") REFERENCES "freshsave"."bakeries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freshsave"."products" ADD CONSTRAINT "products_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "freshsave"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freshsave"."sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "freshsave"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "bakeries_slug_idx" ON "freshsave"."bakeries" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "bakeries_owner_idx" ON "freshsave"."bakeries" USING btree ("owner_id");--> statement-breakpoint
CREATE UNIQUE INDEX "categories_slug_idx" ON "freshsave"."categories" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "order_items_order_idx" ON "freshsave"."order_items" USING btree ("order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "orders_code_idx" ON "freshsave"."orders" USING btree ("code");--> statement-breakpoint
CREATE INDEX "orders_customer_idx" ON "freshsave"."orders" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "orders_bakery_idx" ON "freshsave"."orders" USING btree ("bakery_id");--> statement-breakpoint
CREATE INDEX "products_bakery_idx" ON "freshsave"."products" USING btree ("bakery_id");--> statement-breakpoint
CREATE INDEX "products_expiry_idx" ON "freshsave"."products" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "products_category_idx" ON "freshsave"."products" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "freshsave"."sessions" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_idx" ON "freshsave"."users" USING btree ("email");