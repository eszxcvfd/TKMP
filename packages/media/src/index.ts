export interface MediaAsset {
  readonly id: string;
  readonly url: string;
  readonly contentType: string;
}

export interface MediaPort {
  upload(asset: Buffer, filename: string, contentType: string): Promise<MediaAsset>;
}
