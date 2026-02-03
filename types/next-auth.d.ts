import "next-auth";
import { UserRole } from "@prisma/client";

declare module "next-auth" {
  interface User {
    id: string;
    role: UserRole;
    organizationId: string;
    organizationName: string;
    organizationSlug: string;
  }

  interface Session {
    user: User & {
      id: string;
      role: string;
      organizationId: string;
      organizationName: string;
      organizationSlug: string;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: string;
    organizationId: string;
    organizationName: string;
    organizationSlug: string;
  }
}
