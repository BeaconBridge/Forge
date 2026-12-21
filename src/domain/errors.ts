export type ErrorCode =
  | 'Validation' | 'DuplicateName' | 'NotFound' | 'OwnerMismatch' | 'Conflict'
  | 'StorageUnavailable' | 'QuotaExceeded' | 'UnsupportedSchema' | 'ImportInvalid' | 'DraftExists';

export class ForgeError extends Error {
  constructor(public code: ErrorCode, message: string, public details?: unknown) {
    super(message);
    this.name = 'ForgeError';
  }
}

/** Map any thrown value to a ForgeError without leaking payloads. */
export function toForgeError(e: unknown): ForgeError {
  if (e instanceof ForgeError) return e;
  const name = (e as { name?: string } | null)?.name;
  if (name === 'QuotaExceededError') return new ForgeError('QuotaExceeded', 'Your device is out of storage. Free some space and try again.');
  if (name === 'ConstraintError') return new ForgeError('Conflict', 'That item already exists.');
  if (name === 'VersionError' || name === 'UpgradeError') return new ForgeError('UnsupportedSchema', 'This data needs a newer version of Forge.');
  return new ForgeError('StorageUnavailable', 'Forge could not save to this device. Your entries are still on screen.');
}

export function userMessage(e: unknown): string {
  return toForgeError(e).message;
}
