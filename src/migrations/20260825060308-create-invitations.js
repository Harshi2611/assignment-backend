"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("invitations", {
      id: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4,
      },

      organization_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "organizations",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },

      email: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },

      role_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "roles",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },

      token: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
      },

      expires_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },

      status: {
        type: Sequelize.ENUM("pending", "accepted", "expired", "cancelled"),
        allowNull: false,
        defaultValue: "pending",
      },

      invited_by: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },

      accepted_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },

      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },

      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn("NOW"),
      },

      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });

    // Useful for looking up invitations by organization
    await queryInterface.addIndex("invitations", ["organization_id"]);

    // Useful for finding invitations by email
    await queryInterface.addIndex("invitations", ["email"]);

    // Useful for checking pending invitations
    await queryInterface.addIndex("invitations", ["status"]);

    // Useful for token lookup
    await queryInterface.addIndex("invitations", ["token"], {
      unique: true,
      name: "invitations_token_unique",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("invitations");

    // Required for PostgreSQL ENUM cleanup
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_invitations_status";',
    );
  },
};
