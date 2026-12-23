export interface IWorker {
  start(workerId: string): Promise<void>;
  stop(): Promise<void>;
}
