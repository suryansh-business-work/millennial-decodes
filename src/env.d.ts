declare namespace App {
  interface Locals {
    isAdminHost: boolean;
    /** '' on admin.millennialdecodes.com, '/admin' in local development. */
    adminBase: string;
    user: { id: string; email: string; username: string; name: string } | null;
  }
}
