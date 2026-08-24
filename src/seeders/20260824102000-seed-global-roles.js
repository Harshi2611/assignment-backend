"use strict";

const { randomUUID } = require("crypto");

const ROLE_NAMES = ["Owner", "Admin", "Editor", "Viewer"];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();

    await queryInterface.bulkInsert(
      "roles",
      ROLE_NAMES.map((name) => ({
        id: randomUUID(),
        name,
        created_at: now,
        updated_at: now,
      })),
      { ignoreDuplicates: true },
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("roles", {
      name: {
        [Sequelize.Op.in]: ROLE_NAMES,
      },
    });
  },
};
