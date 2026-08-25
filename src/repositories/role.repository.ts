import { Role } from "../models";

export const findAllRoles = async () => {
  return Role.findAll({
    attributes: ["id", "name"],
    order: [["name", "ASC"]],
  });
};
