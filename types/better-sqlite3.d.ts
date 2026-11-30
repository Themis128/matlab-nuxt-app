declare module 'better-sqlite3' {
  interface Statement {
    all(...params: unknown[]): unknown[];
    get(...params: unknown[]): unknown;
    run(...params: unknown[]): unknown;
  }
  interface Options {
    readonly?: boolean;
    fileMustExist?: boolean;
    timeout?: number;
    [key: string]: unknown;
  }
  class Database {
    constructor(filename: string, options?: Options);
    prepare(sql: string): Statement;
    close(): void;
    pragma(source: string, options?: { simple?: boolean }): unknown;
  }
  export default Database;
}
