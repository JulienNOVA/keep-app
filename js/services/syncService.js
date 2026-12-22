export class SyncService {
  constructor(syncAdapter) {
    this.syncAdapter = syncAdapter;
  }
  getStatus() {
    return this.syncAdapter.getStatus();
  }
}
