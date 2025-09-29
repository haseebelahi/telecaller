import { ExcelReader, CustomerRecord } from './excelReader';
import { RoomManager } from './roomManager';
import { SIPManager, SIPConfig } from './sipManager';
import { MetadataUtils } from './metadataUtils';

export interface CallConnectorConfig {
  livekitUrl: string;
  apiKey: string;
  apiSecret: string;
  sipConfig: SIPConfig;
  excelFilePath: string;
  callDelayMs?: number;
  aiAgentIdentity?: string;
}

export class CallConnectorAgent {
  private roomManager: RoomManager;
  private sipManager: SIPManager;
  private config: CallConnectorConfig;

  constructor(config: CallConnectorConfig) {
    this.config = {
      callDelayMs: 5000,
      aiAgentIdentity: 'ai-agent',
      ...config
    };

    this.roomManager = new RoomManager(
      this.config.livekitUrl,
      this.config.apiKey,
      this.config.apiSecret
    );

    this.sipManager = new SIPManager(
      this.config.livekitUrl,
      this.config.apiKey,
      this.config.apiSecret,
      this.config.sipConfig
    );
  }

  async initialize(): Promise<void> {
    console.log('🚀 Initializing Call Connector Agent...');

    try {
      // Setup SIP trunk first
      await this.sipManager.setupSIPTrunk();
      console.log('✓ SIP trunk initialized');
    } catch (error) {
      console.error('Failed to initialize SIP trunk:', error);
      throw error;
    }
  }

  async processAllCustomers(): Promise<void> {
    console.log(`📊 Reading customer data from: ${this.config.excelFilePath}`);

    const customers = await ExcelReader.readCustomers(this.config.excelFilePath);

    if (customers.length === 0) {
      console.log('❌ No customers found in Excel file');
      return;
    }

    console.log(`📞 Starting calls for ${customers.length} customers`);

    for (let i = 0; i < customers.length; i++) {
      const customer = customers[i];
      const callNumber = i + 1;

      console.log(`\n[${callNumber}/${customers.length}] Processing: ${customer.name} (${customer.phoneNumber})`);

      try {
        await this.processCustomer(customer, callNumber);

        // Wait between calls to avoid overwhelming the system
        if (i < customers.length - 1) {
          console.log(`⏳ Waiting ${this.config.callDelayMs}ms before next call...`);
          await this.delay(this.config.callDelayMs!);
        }
      } catch (error) {
        console.error(`❌ Failed to process ${customer.name}:`, error);
        // Continue with next customer instead of stopping
      }
    }

    console.log('\n✅ All customers processed!');
  }

  async processCustomer(customer: CustomerRecord, callNumber: number): Promise<void> {
    const roomName = `dealership-${customer.name.replace(/[^a-zA-Z0-9]/g, '')}-${Date.now()}`;
    const sessionId = `session-${Date.now()}-${callNumber}`;

    try {
      // 1. Prepare metadata for the call
      console.log(`  📋 Preparing customer metadata...`);
      const customerAttributes = MetadataUtils.createCustomerAttributes(customer, 'customer_outreach');
      const roomMetadata = MetadataUtils.createRoomMetadata(customer, sessionId);
      const participantMetadata = MetadataUtils.createParticipantMetadata(customer);
      const formattedAttributes = MetadataUtils.formatForParticipantAttributes(customerAttributes);

      // Log metadata information
      MetadataUtils.logMetadataInfo(customer, customerAttributes, roomMetadata);

      // 2. Create room with call context metadata
      console.log(`  📝 Creating room: ${roomName}`);
      await this.roomManager.createRoom(roomName, roomMetadata);

      // 3. Generate token for AI agent
      console.log(`  🤖 Preparing AI agent token`);
      const agentToken = await this.roomManager.generateAgentToken(
        roomName,
        this.config.aiAgentIdentity!
      );

      // 4. Notify AI agent with customer context
      console.log(`  🔗 Notifying AI agent with customer context...`);
      await this.notifyAIAgent(roomName, agentToken, customer, customerAttributes);

      // 5. Initiate outbound call with customer attributes
      console.log(`  📞 Making call to +${customer.phoneNumber}`);
      const sipParticipant = await this.sipManager.makeOutboundCall(
        `+${customer.phoneNumber}`,
        roomName,
        customer.name,
        formattedAttributes,
        participantMetadata
      );

      console.log(`  ✅ Call initiated successfully for ${customer.name}`);
      console.log(`     Room: ${roomName}`);
      console.log(`     Session ID: ${sessionId}`);
      console.log(`     SIP Participant ID: ${sipParticipant.participantIdentity}`);

    } catch (error) {
      console.error(`  ❌ Failed to process customer ${customer.name}:`, error);
      throw error;
    }
  }

  private async notifyAIAgent(
    roomName: string,
    token: string,
    customer: CustomerRecord,
    customerAttributes?: any
  ): Promise<void> {
    // This is a placeholder for AI agent integration
    // You would implement the actual logic to connect your AI agent to the room here
    console.log(`  🤖 [PLACEHOLDER] AI agent should join room: ${roomName}`);
    console.log(`     Token: ${token.substring(0, 20)}...`);
    console.log(`     Customer: ${customer.name} - ${customer.phoneNumber}`);

    if (customerAttributes) {
      console.log(`     Customer Type: ${customerAttributes.customer_type}`);
      console.log(`     Account Status: ${customerAttributes.account_status}`);
      console.log(`     Language: ${customerAttributes.language}`);
      if (customerAttributes.purchase_history) {
        console.log(`     Purchase History: ${customerAttributes.purchase_history}`);
      }
      if (customerAttributes.special_notes) {
        console.log(`     Special Notes: ${customerAttributes.special_notes}`);
      }
    }

    // Example integration methods:
    //
    // 1. Webhook to your AI agent service:
    // await fetch('https://your-ai-agent.com/join-room', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ roomName, token, customer, customerAttributes })
    // });
    //
    // 2. Message queue (Redis/RabbitMQ):
    // await redisClient.publish('ai-agent-rooms', JSON.stringify({
    //   roomName, token, customer, customerAttributes
    // }));
    //
    // 3. Direct API call to your agent:
    // await this.aiAgentService.joinRoom(roomName, token, customer, customerAttributes);
  }

  async listActiveRooms(): Promise<any[]> {
    try {
      return await this.roomManager.listRooms();
    } catch (error) {
      console.error('Failed to list rooms:', error);
      throw error;
    }
  }

  async listSIPTrunks(): Promise<any[]> {
    try {
      return await this.sipManager.listSIPTrunks();
    } catch (error) {
      console.error('Failed to list SIP trunks:', error);
      throw error;
    }
  }

  async showTrunkStatus(): Promise<void> {
    try {
      const currentTrunkId = this.sipManager.getTrunkId();
      const trunkInfo = await this.sipManager.getTrunkInfo();

      console.log('📞 SIP Trunk Status:');
      console.log(`Current Trunk ID: ${currentTrunkId || 'None'}`);

      if (trunkInfo) {
        console.log(`Name: ${trunkInfo.name}`);
        console.log(`Address: ${trunkInfo.address}`);
        console.log(`Numbers: ${trunkInfo.numbers?.join(', ') || 'None'}`);
        console.log(`Status: Active`);
      } else if (currentTrunkId) {
        console.log(`Status: Trunk ID set but not found in listing`);
      } else {
        console.log(`Status: No trunk configured`);
      }
    } catch (error) {
      console.error('Failed to get trunk status:', error);
      throw error;
    }
  }

  async cleanup(): Promise<void> {
    console.log('🧹 Starting cleanup...');

    try {
      // List active rooms
      const rooms = await this.roomManager.listRooms();
      console.log(`Found ${rooms.length} active rooms`);

      // Clean up call-connector rooms (rooms created by this agent)
      const callConnectorRooms = rooms.filter(room =>
        room.name?.startsWith('call-') &&
        room.metadata &&
        JSON.parse(room.metadata).purpose === 'voice-call'
      );

      console.log(`Cleaning up ${callConnectorRooms.length} call-connector rooms...`);

      for (const room of callConnectorRooms) {
        try {
          await this.roomManager.deleteRoom(room.name);
        } catch (error) {
          console.warn(`Failed to delete room ${room.name}:`, error);
        }
      }

      // Clean up SIP trunks created by this agent
      console.log('Cleaning up SIP trunks...');
      await this.sipManager.cleanupCallConnectorTrunks();

      console.log('✅ Cleanup completed');
    } catch (error) {
      console.error('Failed during cleanup:', error);
      throw error;
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Utility method to test a single call
  async testCall(phoneNumber: string, customerName: string): Promise<void> {
    console.log(`🧪 Testing call to ${phoneNumber} (${customerName})`);

    const testCustomer: CustomerRecord = {
      name: customerName,
      phoneNumber: phoneNumber
    };

    await this.processCustomer(testCustomer, 1);
  }
}