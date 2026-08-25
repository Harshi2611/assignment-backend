import { Op } from "sequelize";
import { Role } from "../models";

export const findAllRoles = async () => {
  return Role.findAll({
    where: {
      name: {
        [Op.ne]: "Owner",
      },
    },
    attributes: ["id", "name"],
    order: [["name", "ASC"]],
  });
};
