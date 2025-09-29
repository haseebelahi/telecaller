import { CustomerRecord } from './excelReader';

export interface CustomerAttributes {
  // Customer identification
  customer_name: string;
  customer_phone: string;

  // Customer classification
  customer_type: string;
  account_status: string;

  // Customer preferences and history
  purchase_history?: string;
  preferences?: string;
  language: string;
  timezone?: string;

  // Contact history
  last_contact_date?: string;
  special_notes?: string;

  // Call context
  call_initiated_at: string;
  call_purpose: string;
}

export interface CallContext {
  call_purpose: string;
  call_initiated_at: string;
  agent_persona: string;
  max_duration_seconds: number;
  customer_count_today?: number;
  session_id: string;
}

export class MetadataUtils {
  /**
   * Convert customer record to participant attributes for the SIP participant
   */
  static createCustomerAttributes(customer: CustomerRecord, callPurpose: string = 'customer_contact'): CustomerAttributes {
    const attributes: CustomerAttributes = {
      // Core customer info
      customer_name: customer.name,
      customer_phone: customer.phoneNumber,

      // Customer classification
      customer_type: customer.customer_type || 'standard',
      account_status: customer.account_status || 'active',

      // Preferences and history
      purchase_history: customer.purchase_history || '',
      preferences: customer.preferences || '',
      language: customer.language || 'en-US',
      timezone: customer.timezone || '',

      // Contact history
      last_contact_date: customer.last_contact_date || '',
      special_notes: customer.special_notes || '',

      // Call context
      call_initiated_at: new Date().toISOString(),
      call_purpose: callPurpose
    };

    return attributes;
  }

  /**
   * Create room metadata for call context
   */
  static createRoomMetadata(customer: CustomerRecord, sessionId: string): string {
    const callContext: CallContext = {
      call_purpose: 'customer_outreach',
      call_initiated_at: new Date().toISOString(),
      agent_persona: 'friendly_professional',
      max_duration_seconds: 300, // 5 minutes
      session_id: sessionId
    };

    return JSON.stringify(callContext);
  }

  /**
   * Convert customer attributes to a format suitable for LiveKit participant attributes
   */
  static formatForParticipantAttributes(attributes: CustomerAttributes): Record<string, string> {
    const formatted: Record<string, string> = {};

    Object.entries(attributes).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formatted[key] = String(value);
      }
    });

    return formatted;
  }

  /**
   * Create participant metadata (single string) with essential customer info
   */
  static createParticipantMetadata(customer: CustomerRecord): string {
    const metadata = {
      name: customer.name,
      phone: customer.phoneNumber,
      type: customer.customer_type || 'standard',
      status: customer.account_status || 'active',
      callTime: new Date().toISOString()
    };

    return JSON.stringify(metadata);
  }

  /**
   * Validate metadata size limits (64 KiB for both attributes and metadata)
   */
  static validateMetadataSize(metadata: string | Record<string, string>): { valid: boolean; size: number; limit: number } {
    const limit = 64 * 1024; // 64 KiB
    let size: number;

    if (typeof metadata === 'string') {
      size = Buffer.byteLength(metadata, 'utf8');
    } else {
      // Calculate size of all keys and values combined
      size = Object.entries(metadata).reduce((total, [key, value]) => {
        return total + Buffer.byteLength(key, 'utf8') + Buffer.byteLength(value, 'utf8');
      }, 0);
    }

    return {
      valid: size <= limit,
      size,
      limit
    };
  }

  /**
   * Log metadata information for debugging
   */
  static logMetadataInfo(customer: CustomerRecord, attributes: CustomerAttributes, roomMetadata: string): void {
    console.log(`  📋 Customer Metadata:`);
    console.log(`     Name: ${customer.name}`);
    console.log(`     Type: ${attributes.customer_type}`);
    console.log(`     Status: ${attributes.account_status}`);
    console.log(`     Language: ${attributes.language}`);

    if (attributes.purchase_history) {
      console.log(`     Purchase History: ${attributes.purchase_history}`);
    }
    if (attributes.special_notes) {
      console.log(`     Notes: ${attributes.special_notes}`);
    }

    // Validate sizes
    const attrValidation = this.validateMetadataSize(this.formatForParticipantAttributes(attributes));
    const metaValidation = this.validateMetadataSize(roomMetadata);

    console.log(`  📊 Metadata Size: Attributes ${attrValidation.size}B, Room ${metaValidation.size}B (limit: ${attrValidation.limit}B)`);

    if (!attrValidation.valid || !metaValidation.valid) {
      console.warn(`  ⚠️  Metadata size exceeds limits!`);
    }
  }
}