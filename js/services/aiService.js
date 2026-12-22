export class AIProcessingService {
  constructor(provider = null) {
    this.provider = provider;
  }
  isEnabled() {
    return Boolean(this.provider);
  }
}
