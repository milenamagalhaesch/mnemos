export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export class SetupError extends Error {
  constructor(message: string, public stage: 'environment'|'database'|'storage' = 'environment') { super(message); }
}
