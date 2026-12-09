CREATE TYPE "public"."room_kind" AS ENUM('secret_friend', 'secret_enemy', 'raffle');--> statement-breakpoint
CREATE TYPE "public"."room_status" AS ENUM('open', 'drawn', 'failed', 'canceled');--> statement-breakpoint
CREATE TYPE "public"."wishlist_visibility" AS ENUM('everyone', 'drawer_only');--> statement-breakpoint
CREATE TABLE "room_exclusions" (
	"room_id" uuid NOT NULL,
	"giver_id" uuid NOT NULL,
	"receiver_id" uuid NOT NULL,
	CONSTRAINT "room_exclusions_room_id_giver_id_receiver_id_pk" PRIMARY KEY("room_id","giver_id","receiver_id")
);
--> statement-breakpoint
CREATE TABLE "room_members" (
	"room_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"wishlist" text DEFAULT '' NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "room_members_room_id_user_id_pk" PRIMARY KEY("room_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"owner_id" uuid NOT NULL,
	"name" text NOT NULL,
	"kind" "room_kind" NOT NULL,
	"password_hash" text NOT NULL,
	"draw_at" timestamp with time zone NOT NULL,
	"status" "room_status" DEFAULT 'open' NOT NULL,
	"budget_cents" integer,
	"message" text,
	"winners_count" integer,
	"wishlist_visibility" "wishlist_visibility" DEFAULT 'everyone' NOT NULL,
	"failure_reason" text,
	"drawn_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rooms_code_unique" UNIQUE("code")
);
--> statement-breakpoint
ALTER TABLE "room_exclusions" ADD CONSTRAINT "room_exclusions_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_exclusions" ADD CONSTRAINT "room_exclusions_giver_id_users_id_fk" FOREIGN KEY ("giver_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_exclusions" ADD CONSTRAINT "room_exclusions_receiver_id_users_id_fk" FOREIGN KEY ("receiver_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_members" ADD CONSTRAINT "room_members_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_members" ADD CONSTRAINT "room_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "i_room_members_user" ON "room_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "i_rooms_owner" ON "rooms" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "i_rooms_status_draw_at" ON "rooms" USING btree ("status","draw_at");