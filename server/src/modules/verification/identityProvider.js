/**
 * Modular identity verification provider interface.
 * Never simulates government/Aadhaar verification and never stores raw Aadhaar
 * numbers or biometric data. Real KYC providers plug into this contract.
 */
export class BaseIdentityProvider {
  constructor(name) {
    this.name = name;
  }

  // eslint-disable-next-line no-unused-vars
  async initiateVerification({ user, type, metadata }) {
    throw new Error('Not implemented');
  }
}

export class ManualReviewProvider extends BaseIdentityProvider {
  constructor() {
    super('MANUAL_ADMIN');
  }

  async initiateVerification({ user, type, reference }) {
    return {
      provider: this.name,
      status: 'PENDING',
      reference: reference || `${type}-${String(user._id).slice(-6)}-${Date.now()}`,
      requiresAdminReview: true,
    };
  }
}

export function getIdentityProvider(providerName = 'MANUAL_ADMIN') {
  // Future approved KYC providers (e.g., Digilocker-approved partner) can be registered here
  switch (providerName) {
    case 'MANUAL_ADMIN':
    default:
      return new ManualReviewProvider();
  }
}

