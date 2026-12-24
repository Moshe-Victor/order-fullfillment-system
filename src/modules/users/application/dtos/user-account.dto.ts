import type { Role } from "@/modules/users/domain/roles";

// Someone who can use the app, as the admin sees them. It's plain data, so a page can send it to the
// browser.
export interface UserAccount {
  id: string;
  name: string;
  email: string;
  roles: readonly Role[];
  // Where they work. Only warehouse and shop staff need one.
  locationId: string | null;
}

// What an admin chooses about someone. The roles are checked when the user is made.
export interface UserDetails {
  name: string;
  roles: string[];
  locationId: string | null;
}
