import { Injectable, inject } from '@zeltjs/core';
import { eq } from 'drizzle-orm';

import type { UserId } from '../../../domain/user/user.id';
import { DrizzleService } from '../../db/drizzle.service';
import { user } from '../../db/schema';

export type UserContact = { readonly name: string; readonly email: string };

/** Reads the users Better Auth manages; the app never writes them. */
@Injectable()
export class UserRepository {
  constructor(private readonly db = inject(DrizzleService)) {}

  async findContact(id: UserId): Promise<UserContact | null> {
    const [row] = await this.db.client
      .select({ name: user.name, email: user.email })
      .from(user)
      .where(eq(user.id, id));
    return row ?? null;
  }

  async adminContacts(): Promise<readonly UserContact[]> {
    return this.db.client
      .select({ name: user.name, email: user.email })
      .from(user)
      .where(eq(user.role, 'admin'));
  }
}
