import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  // 1. Workspaces
  await knex.schema.createTable("workspaces", (table) => {
    table.increments("id").primary();
    table.integer("user_id").unsigned().references("id").inTable("users").onDelete("CASCADE");
    table.string("name").notNullable();
    table.text("description");
    table.timestamps(true, true);
  });

  // 2. Boards
  await knex.schema.createTable("boards", (table) => {
    table.increments("id").primary();
    table.integer("workspace_id").unsigned().references("id").inTable("workspaces").onDelete("CASCADE");
    table.string("title").notNullable();
    table.text("description");
    table.string("status").defaultTo("active"); // active, archived
    table.integer("position").defaultTo(0);
    table.string("background").defaultTo("default"); // For storage custom background info
    table.timestamps(true, true);
  });

  // 3. Lists
  await knex.schema.createTable("lists", (table) => {
    table.increments("id").primary();
    table.integer("board_id").unsigned().references("id").inTable("boards").onDelete("CASCADE");
    table.string("title").notNullable();
    table.integer("position").defaultTo(0);
    table.boolean("is_archived").defaultTo(false);
    table.timestamps(true, true);
  });

  // 4. Cards
  await knex.schema.createTable("cards", (table) => {
    table.increments("id").primary();
    table.integer("list_id").unsigned().references("id").inTable("lists").onDelete("CASCADE");
    table.string("title").notNullable();
    table.text("content"); // Rich text content
    table.integer("position").defaultTo(0);
    table.string("priority").defaultTo("medium"); // low, medium, high
    table.dateTime("deadline").nullable();
    table.boolean("is_archived").defaultTo(false);
    table.json("checklist").nullable(); // Array of checklist items
    table.json("labels").nullable(); // Array of label objects { text, color }
    table.timestamps(true, true);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists("cards");
  await knex.schema.dropTableIfExists("lists");
  await knex.schema.dropTableIfExists("boards");
  await knex.schema.dropTableIfExists("workspaces");
}

