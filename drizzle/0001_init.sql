CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "name" text NOT NULL,
  "email" text NOT NULL,
  "phone" text,
  "password_hash" text NOT NULL,
  "email_verified_at" timestamptz,
  "role" text NOT NULL DEFAULT 'customer',
  "two_factor_enabled" boolean NOT NULL DEFAULT false,
  "two_factor_secret_encrypted" text,
  "backup_codes_json" jsonb DEFAULT '[]'::jsonb,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "users_email_idx" ON "users" ("email");

CREATE TABLE IF NOT EXISTS "sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "token_hash" text NOT NULL,
  "two_factor_verified" boolean NOT NULL DEFAULT false,
  "expires_at" timestamptz NOT NULL,
  "ip_address" text,
  "user_agent" text,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "sessions_token_hash_idx" ON "sessions" ("token_hash");
CREATE INDEX IF NOT EXISTS "sessions_user_id_idx" ON "sessions" ("user_id");

CREATE TABLE IF NOT EXISTS "verification_tokens" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid REFERENCES "users"("id") ON DELETE CASCADE,
  "email" text NOT NULL,
  "type" text NOT NULL,
  "code_hash" text NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "attempts" integer NOT NULL DEFAULT 0,
  "consumed_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "vt_email_type_idx" ON "verification_tokens" ("email", "type");

CREATE TABLE IF NOT EXISTS "addresses" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "label" text NOT NULL DEFAULT 'Studio',
  "full_name" text NOT NULL,
  "phone" text NOT NULL,
  "line1" text NOT NULL,
  "line2" text,
  "city" text NOT NULL,
  "state" text NOT NULL,
  "pincode" text NOT NULL,
  "is_default" boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "addresses_user_id_idx" ON "addresses" ("user_id");

CREATE TABLE IF NOT EXISTS "categories" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "slug" text NOT NULL,
  "name" text NOT NULL,
  "count_label" text NOT NULL,
  "tagline" text NOT NULL,
  "image" text NOT NULL,
  "aspect" text NOT NULL DEFAULT 'wide',
  "sort_order" integer NOT NULL DEFAULT 0,
  "is_active" boolean NOT NULL DEFAULT true,
  "seo_title" text,
  "seo_description" text
);
CREATE UNIQUE INDEX IF NOT EXISTS "categories_slug_idx" ON "categories" ("slug");

CREATE TABLE IF NOT EXISTS "products" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "slug" text NOT NULL,
  "name" text NOT NULL,
  "subtitle" text NOT NULL,
  "category_id" uuid NOT NULL REFERENCES "categories"("id") ON DELETE RESTRICT,
  "collection" text NOT NULL,
  "base_price_inr" integer NOT NULL,
  "compare_at_price_inr" integer,
  "short_description" text NOT NULL,
  "description" text NOT NULL,
  "materials_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "in_the_box_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "specs_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "badge" text,
  "featured" boolean NOT NULL DEFAULT false,
  "published" boolean NOT NULL DEFAULT true,
  "seo_title" text,
  "seo_description" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "products_slug_idx" ON "products" ("slug");

CREATE TABLE IF NOT EXISTS "product_variants" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "sku" text NOT NULL,
  "name" text NOT NULL,
  "hex" text NOT NULL,
  "image" text NOT NULL,
  "hover_image" text NOT NULL,
  "stock" integer NOT NULL DEFAULT 0,
  "low_stock_threshold" integer NOT NULL DEFAULT 5,
  "sort_order" integer NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS "product_variants_sku_idx" ON "product_variants" ("sku");
CREATE INDEX IF NOT EXISTS "product_variants_product_idx" ON "product_variants" ("product_id");

CREATE TABLE IF NOT EXISTS "product_sizes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "label" text NOT NULL,
  "dimensions" text NOT NULL,
  "price_delta_inr" integer NOT NULL DEFAULT 0,
  "sort_order" integer NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS "product_sizes_product_idx" ON "product_sizes" ("product_id");

CREATE TABLE IF NOT EXISTS "wishlists" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "wishlists_user_product_idx" ON "wishlists" ("user_id", "product_id");

CREATE TABLE IF NOT EXISTS "cart_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "owner_key" text NOT NULL,
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "variant_id" uuid NOT NULL REFERENCES "product_variants"("id") ON DELETE CASCADE,
  "size_id" uuid REFERENCES "product_sizes"("id") ON DELETE SET NULL,
  "quantity" integer NOT NULL DEFAULT 1,
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "cart_items_owner_idx" ON "cart_items" ("owner_key");

CREATE TABLE IF NOT EXISTS "coupons" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "code" text NOT NULL,
  "type" text NOT NULL,
  "value" integer NOT NULL,
  "min_order_inr" integer NOT NULL DEFAULT 0,
  "label" text NOT NULL,
  "max_uses" integer,
  "used_count" integer NOT NULL DEFAULT 0,
  "is_active" boolean NOT NULL DEFAULT true,
  "expires_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "coupons_code_idx" ON "coupons" ("code");

CREATE TABLE IF NOT EXISTS "orders" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "order_number" text NOT NULL,
  "user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "customer_name" text NOT NULL,
  "email" text NOT NULL,
  "phone" text NOT NULL,
  "shipping_address_json" jsonb NOT NULL,
  "payment_method" text NOT NULL,
  "payment_status" text NOT NULL DEFAULT 'pending',
  "order_status" text NOT NULL DEFAULT 'Confirmed',
  "razorpay_order_id" text,
  "razorpay_payment_id" text,
  "razorpay_signature" text,
  "coupon_code" text,
  "subtotal_inr" integer NOT NULL,
  "discount_inr" integer NOT NULL DEFAULT 0,
  "shipping_inr" integer NOT NULL DEFAULT 0,
  "gst_inr" integer NOT NULL DEFAULT 0,
  "total_inr" integer NOT NULL,
  "tracking_number" text,
  "courier_name" text,
  "refund_amount_inr" integer NOT NULL DEFAULT 0,
  "refund_reason" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "orders_number_idx" ON "orders" ("order_number");
CREATE INDEX IF NOT EXISTS "orders_user_idx" ON "orders" ("user_id");
CREATE INDEX IF NOT EXISTS "orders_email_idx" ON "orders" ("email");

CREATE TABLE IF NOT EXISTS "order_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "order_id" uuid NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
  "product_id" uuid REFERENCES "products"("id") ON DELETE SET NULL,
  "variant_id" uuid REFERENCES "product_variants"("id") ON DELETE SET NULL,
  "sku" text NOT NULL,
  "product_name" text NOT NULL,
  "variant_name" text NOT NULL,
  "size_label" text,
  "quantity" integer NOT NULL,
  "unit_price_inr" integer NOT NULL
);
CREATE INDEX IF NOT EXISTS "order_items_order_idx" ON "order_items" ("order_id");

CREATE TABLE IF NOT EXISTS "site_settings" (
  "id" text PRIMARY KEY,
  "announcement_text" text NOT NULL DEFAULT '',
  "banner_active" boolean NOT NULL DEFAULT false,
  "hero_eyebrow" text NOT NULL,
  "hero_title" text NOT NULL,
  "hero_subtitle" text NOT NULL,
  "hero_image" text NOT NULL,
  "philosophy_heading" text NOT NULL,
  "philosophy_body" text NOT NULL,
  "story_heading" text NOT NULL,
  "story_body" text NOT NULL,
  "seo_title" text NOT NULL,
  "seo_description" text NOT NULL,
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "journal_posts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "slug" text NOT NULL,
  "title" text NOT NULL,
  "category" text NOT NULL,
  "published_date" text NOT NULL,
  "read_time" text NOT NULL,
  "excerpt" text NOT NULL,
  "image" text NOT NULL,
  "body_json" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "published" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "journal_posts_slug_idx" ON "journal_posts" ("slug");

CREATE TABLE IF NOT EXISTS "contact_messages" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "name" text NOT NULL,
  "email" text NOT NULL,
  "topic" text NOT NULL,
  "message" text NOT NULL,
  "status" text NOT NULL DEFAULT 'open',
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "newsletter_subscribers" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "email" text NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "newsletter_email_idx" ON "newsletter_subscribers" ("email");

CREATE TABLE IF NOT EXISTS "audit_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "actor_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "actor_email" text NOT NULL,
  "action" text NOT NULL,
  "entity_type" text NOT NULL,
  "entity_id" text,
  "details_json" jsonb DEFAULT '{}'::jsonb,
  "ip_address" text,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "audit_logs_created_idx" ON "audit_logs" ("created_at");
