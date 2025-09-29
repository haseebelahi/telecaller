import { SipClient } from 'livekit-server-sdk';

export interface SIPConfig {
  address: string;
  username: string;
  password: string;
  phoneNumber: string;
}

export class SIPManager {
  private sipClient: SipClient;
  private sipConfig: SIPConfig;
  private trunkId?: string;

  constructor(livekitUrl: string, apiKey: string, apiSecret: string, sipConfig: SIPConfig) {
    this.sipClient = new SipClient(livekitUrl, apiKey, apiSecret);
    this.sipConfig = sipConfig;
  }

  async setupSIPTrunk(): Promise<string> {
    try {
      // First, check if we already have a trunk for this configuration
      const existingTrunks = await this.listSIPTrunks();
      const existingTrunk = existingTrunks.find(trunk =>
        trunk.address === this.sipConfig.address &&
        trunk.numbers?.includes(this.sipConfig.phoneNumber)
      );

      if (existingTrunk) {
        this.trunkId = existingTrunk.sipTrunkId;
        console.log(`✓ Using existing SIP trunk: ${this.trunkId}`);
        return this.trunkId!;
      }

      console.log('Creating new SIP outbound trunk...');

      const trunkInfo = await this.sipClient.createSipOutboundTrunk(
        `call-connector-trunk`,
        this.sipConfig.address,
        [this.sipConfig.phoneNumber],
        {
          authUsername: this.sipConfig.username,
          transport: 0,
          authPassword: this.sipConfig.password,
          metadata: JSON.stringify({
            purpose: 'call-connector-reusable',
            created: new Date().toISOString()
          })
      });

      this.trunkId = trunkInfo.sipTrunkId;
      console.log(`✓ New SIP trunk created with ID: ${this.trunkId}`);
      return this.trunkId;
    } catch (error: any) {
      console.error('Failed to setup SIP trunk:', error);
      throw error;
    }
  }

  async makeOutboundCall(
    phoneNumber: string,
    roomName: string,
    participantName: string,
    participantAttributes?: Record<string, string>,
    participantMetadata?: string,
    trunkId?: string
  ): Promise<any> {
    try {
      const activeTrunkId = trunkId || this.trunkId;
      if (!activeTrunkId) {
        throw new Error('No SIP trunk available. Please setup trunk first.');
      }

      console.log(`📞 Initiating call to ${phoneNumber} for room ${roomName}...`);

      const sipParticipant = await this.sipClient.createSipParticipant(
        activeTrunkId,
        phoneNumber,
        roomName,
        {
          participantIdentity: `caller-${phoneNumber.replace(/[^0-9]/g, '')}-${Date.now()}`,
          participantName: participantName,
          participantMetadata: participantMetadata || JSON.stringify({
            phoneNumber: phoneNumber,
            callTime: new Date().toISOString()
          }),
          participantAttributes: participantAttributes || {},
          krispEnabled: true,
          waitUntilAnswered: true,
          playDialtone: true,
          ringingTimeout: 30,
          maxCallDuration: 300
        }
      );

      console.log(`✓ SIP participant created for ${phoneNumber}`);
      return sipParticipant;
    } catch (error) {
      console.error(`Failed to make call to ${phoneNumber}:`, error);
      throw error;
    }
  }

  async listSIPTrunks(): Promise<any[]> {
    try {
      const trunks = await this.sipClient.listSipOutboundTrunk();
      return trunks;
    } catch (error) {
      console.error('Failed to list SIP trunks:', error);
      throw error;
    }
  }

  async deleteSIPTrunk(trunkId: string): Promise<void> {
    try {
      await this.sipClient.deleteSipTrunk(trunkId);
      console.log(`✓ SIP trunk deleted: ${trunkId}`);
    } catch (error) {
      console.error(`Failed to delete SIP trunk ${trunkId}:`, error);
      throw error;
    }
  }

  getTrunkId(): string | undefined {
    return this.trunkId;
  }

  setTrunkId(trunkId: string): void {
    this.trunkId = trunkId;
  }

  async cleanupCallConnectorTrunks(): Promise<void> {
    try {
      const trunks = await this.listSIPTrunks();
      const callConnectorTrunks = trunks.filter(trunk =>
        trunk.name?.includes('call-connector') ||
        (trunk.metadata && JSON.parse(trunk.metadata).purpose?.includes('call-connector'))
      );

      console.log(`Found ${callConnectorTrunks.length} call-connector trunks to cleanup`);

      for (const trunk of callConnectorTrunks) {
        try {
          await this.deleteSIPTrunk(trunk.sipTrunkId);
        } catch (error) {
          console.warn(`Failed to delete trunk ${trunk.sipTrunkId}:`, error);
        }
      }

      this.trunkId = undefined;
      console.log('✓ Call connector trunks cleanup completed');
    } catch (error) {
      console.error('Failed to cleanup trunks:', error);
      throw error;
    }
  }

  async getTrunkInfo(): Promise<any | null> {
    if (!this.trunkId) return null;

    try {
      const trunks = await this.listSIPTrunks();
      return trunks.find(trunk => trunk.sipTrunkId === this.trunkId) || null;
    } catch (error) {
      console.error('Failed to get trunk info:', error);
      return null;
    }
  }
}