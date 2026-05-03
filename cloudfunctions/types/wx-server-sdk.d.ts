declare module "wx-server-sdk" {
  interface WxContext {
    OPENID: string;
  }

  interface WxServerSdk {
    DYNAMIC_CURRENT_ENV: string;
    init(options: { env: string }): void;
    database(): unknown;
    getWXContext(): WxContext;
    uploadFile(input: { cloudPath: string; fileContent: Uint8Array }): Promise<{
      fileID?: string;
      fileId?: string;
    }>;
  }

  const cloud: WxServerSdk;

  export default cloud;
}
