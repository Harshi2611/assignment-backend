"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("files", {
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
      uploaded_by: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      original_name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      storage_key: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      file_type: {
        type: Sequelize.ENUM("pdf", "docx", "png", "jpg"),
        allowNull: false,
      },
      mime_type: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      size_bytes: {
        type: Sequelize.BIGINT,
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM("pending", "processing", "processed", "failed"),
        allowNull: false,
        defaultValue: "pending",
      },
      metadata: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      thumbnail_key: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      failure_reason: {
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
      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
    });

    // composite indexes — tenant-scoped queries always lead with organization_id
    await queryInterface.addIndex("files", ["organization_id", "status"], {
      name: "files_org_status_idx",
    });

    await queryInterface.addIndex("files", ["organization_id", "uploaded_by"], {
      name: "files_org_uploaded_by_idx",
    });

    await queryInterface.addIndex("files", ["organization_id", "file_type"], {
      name: "files_org_file_type_idx",
    });

    // supports "files uploaded this week" aggregation, tenant-scoped + time-ranged
    await queryInterface.addIndex("files", ["organization_id", "created_at"], {
      name: "files_org_created_at_idx",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("files");
    // drop the ENUM types explicitly, Postgres won't clean these up on dropTable
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_files_file_type";',
    );
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_files_status";',
    );
  },
};
