export class CloudSyncAdapter {
  async getStatus() {
    return { mode: 'local-only', cloudConfigured: false };
  }
}
