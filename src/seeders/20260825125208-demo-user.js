"use strict";

const { randomUUID } = require("crypto");
const bcrypt = require("bcryptjs");

const ORG_NAME = "Abcd";
const OWNER_EMAIL = "harshikarabadiya@gmail.com";
const OWNER_PASSWORD = "Harshi@123"; // change / move to env before running in shared envs

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    // 1. Get the Owner role id (must already exist — run the roles seeder first)
    const [role] = await queryInterface.sequelize.query(
      `SELECT id FROM roles WHERE name = :name LIMIT 1`,
      {
        replacements: { name: "Owner" },
        type: Sequelize.QueryTypes.SELECT,
      },
    );

    if (!role) {
      throw new Error(
        "Owner role not found. Run the roles seeder before this one.",
      );
    }

    // 2. Create organization
    const organizationId = randomUUID();

    await queryInterface.bulkInsert(
      "organizations",
      [
        {
          id: organizationId,
          name: ORG_NAME,
          created_at: now,
          updated_at: now,
        },
      ],
      { ignoreDuplicates: true },
    );

    // 3. Create owner user
    const passwordHash = await bcrypt.hash(OWNER_PASSWORD, 12);

    await queryInterface.bulkInsert(
      "users",
      [
        {
          id: randomUUID(),
          first_name: "John",
          last_name: "Doe",
          email: OWNER_EMAIL,
          password: passwordHash,
          organization_id: organizationId,
          role_id: role.id,
          is_active: true,
          created_at: now,
          updated_at: now,
        },
      ],
      { ignoreDuplicates: true },
    );
  },

  async down(queryInterface, Sequelize) {
    // Delete user(s) first (FK constraint), then organization
    await queryInterface.bulkDelete("users", {
      email: OWNER_EMAIL,
    });

    await queryInterface.bulkDelete("organizations", {
      name: ORG_NAME,
    });
  },
};
