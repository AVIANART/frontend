export interface ILogger {
    trace(message: unknown, ...additional: unknown[]): void
    debug(message: unknown, ...additional: unknown[]): void
    info(message: unknown, ...additional: unknown[]): void
    warn(message: unknown, ...additional: unknown[]): void
    fatal(message: unknown, ...additional: unknown[]): void
}