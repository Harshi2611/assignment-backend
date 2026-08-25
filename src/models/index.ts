import File from "./file.model";
import Invitation from "./invitation.model";
import Job from "./job.model";
import Organization from "./organization.model";
import Permission from "./permission.model";
import RolePermission from "./role-permission.model";
import Role from "./role.model";
import User from "./user.model";

const models = [
  Organization,
  User,
  Role,
  Permission,
  RolePermission,
  File,
  Job,
  Invitation,
];

export {
  File,
  Invitation,
  Job,
  Organization,
  Permission,
  Role,
  RolePermission,
  User,
};
export default models;
