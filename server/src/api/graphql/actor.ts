import { currentUser } from '@zeltjs/core';
import * as v from 'valibot';

import type { AppActor } from '../../domain/domain.kit';
import { UserIdSchema } from '../../domain/user/user.id';

const ActorSchema = v.object({ id: UserIdSchema, role: v.picklist(['user', 'admin']) });

/**
 * The signed-in user as the domain's actor. The GraphQL endpoint only accepts requests with a
 * session, so a missing or malformed user here is a wiring bug and fails loudly.
 */
export const currentActor = (): AppActor => v.parse(ActorSchema, currentUser());
