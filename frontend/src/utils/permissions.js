export const PAGE_ACCESS = {
  dashboard: ["ADMIN", "OWNER", "MANAGER", "EXECUTIVE"],
  inventory: ["ADMIN", "OWNER", "MANAGER", "EXECUTIVE"],
  sales: ["ADMIN", "OWNER", "MANAGER", "EXECUTIVE"],
  purchases: ["ADMIN", "OWNER", "MANAGER", "EXECUTIVE"],
  reports: ["ADMIN", "OWNER"],
  users: ["ADMIN", "OWNER", "MANAGER"],
  medicineMaster: ["ADMIN", "OWNER", "MANAGER", "EXECUTIVE"],

};

export function canAccess(page, role) {
  return PAGE_ACCESS[page]?.includes(role);
}