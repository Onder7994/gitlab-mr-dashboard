/**
 * Extends session and JWT with custom fields (id, role).
 */

import 'next-auth';

declare module 'next-auth' {
  interface User {
    role?: string;
    id?: string;
  }
  interface Session {
    user: {
      id: string;
      role: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role?: string;
    id?: string;
  }
}
