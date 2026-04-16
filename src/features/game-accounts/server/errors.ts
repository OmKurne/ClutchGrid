export type GameAccountServiceErrorCode =
  | "ACCOUNT_ALREADY_LINKED"
  | "ACCOUNT_NOT_FOUND"
  | "ACCOUNT_NOT_READY"
  | "INTEGRATION_UNAVAILABLE"
  | "INVALID_IMPORT_PAYLOAD"
  | "SYNC_FAILED";

export class GameAccountServiceError extends Error {
  code: GameAccountServiceErrorCode;

  constructor(code: GameAccountServiceErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}
