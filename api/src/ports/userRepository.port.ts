// ─────────────────────────────────────────────────────────────────────────────
// Port: IUserRepository
// Hexagonal "driven" port — defines the contract for user persistence.
// No Mongoose / infrastructure imports allowed here.
// ─────────────────────────────────────────────────────────────────────────────

export type UserRole = 'admin' | 'customer';

export interface UserData {
  id: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserData {
  email: string;
  passwordHash: string;
  role: UserRole;
}

export interface IUserRepository {
  /** Find a single user by email (case-insensitive), or null if not found. */
  findByEmail(email: string): Promise<UserData | null>;

  /** Persist a new user and return the saved data. */
  create(data: CreateUserData): Promise<UserData>;
}
