import { domainDefinitionKit } from 'domain-rules';

import type { UserId } from './user/user.id';

export type AppActor = {
  readonly id: UserId;
  readonly role: 'user' | 'admin';
};

export const { model } = domainDefinitionKit<{ actor: AppActor }>();
