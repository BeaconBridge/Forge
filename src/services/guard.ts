import { ForgeError } from '../domain/errors';
import type { Problem } from '../domain/validation/rules';

export function assertValid(problems: Problem[]): void {
  if (problems.length) throw new ForgeError('Validation', problems[0]!.message, problems);
}

/** Owner + optimistic-revision check shared by all edits. */
export function assertOwned<T extends { userId: string; revision: number }>(
  rec: T | undefined, userId: string, expectedRevision?: number,
): T {
  if (!rec) throw new ForgeError('NotFound', 'That item no longer exists.');
  if (rec.userId !== userId) throw new ForgeError('OwnerMismatch', 'That item belongs to a different profile.');
  if (expectedRevision !== undefined && rec.revision !== expectedRevision) {
    throw new ForgeError('Conflict', 'This item changed in another window. Reload to see the latest version.');
  }
  return rec;
}
