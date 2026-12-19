// ─────────────────────────────────────────────────────────────────────────────
// Adapter: MongoUserRepository
// Mongoose implementation of IUserRepository port.
// All low-level MongoDB operations for users are encapsulated here.
// ─────────────────────────────────────────────────────────────────────────────

import { User, IUser } from '../models/User';
import {
  IUserRepository,
  UserData,
  CreateUserData,
} from '../../../ports/userRepository.port';

/** Maps a Mongoose IUser document to the infrastructure-agnostic UserData. */
function toUserData(doc: IUser): UserData {
  return {
    id: doc._id.toString(),
    email: doc.email,
    passwordHash: doc.passwordHash,
    role: doc.role,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export class MongoUserRepository implements IUserRepository {
  async findByEmail(email: string): Promise<UserData | null> {
    const doc = await User.findOne({ email: email.toLowerCase().trim() });
    return doc ? toUserData(doc) : null;
  }

  async create(data: CreateUserData): Promise<UserData> {
    const doc = await new User({
      email: data.email.toLowerCase().trim(),
      passwordHash: data.passwordHash,
      role: data.role,
    }).save();
    return toUserData(doc);
  }
}
