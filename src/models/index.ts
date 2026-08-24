import Organization from "./organization.model";
import Permission from "./permission.model";
import Role from "./role.model";
import RolePermission from "./role-permission.model";
import User from "./user.model";

const models = [Organization, User, Role, Permission, RolePermission];

export { Organization, User, Role, Permission, RolePermission };
export default models;
