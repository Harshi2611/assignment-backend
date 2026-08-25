"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("jobs", {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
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
      file_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "files",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      bullmq_job_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM(
          "queued",
          "active",
          "completed",
          "failed",
          "dead_letter",
        ),
        allowNull: false,
        defaultValue: "queued",
      },
      attempts: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      last_error: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
    });

    await queryInterface.addIndex("jobs", ["organization_id", "status"], {
      name: "jobs_org_status_idx",
    });

    await queryInterface.addIndex("jobs", ["file_id"], {
      name: "jobs_file_id_idx",
    });

    await queryInterface.addIndex("jobs", ["bullmq_job_id"], {
      name: "jobs_bullmq_job_id_unique_idx",
      unique: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("jobs");
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_jobs_status";',
    );
  },
};
