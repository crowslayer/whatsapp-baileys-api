export type RequestFile =
  | {
      source: 'local';
      buffer: Buffer;
      mimetype: string;
      filename: string;
      originalname: string;
      path: string;
    }
  | {
      source: 'remote';
      url: string;
    };
