import { CallConnectorAgent } from './callConnectorAgent';
import { config } from './config';

async function main() {
  const agent = new CallConnectorAgent({
    livekitUrl: config.livekit.url,
    apiKey: config.livekit.apiKey,
    apiSecret: config.livekit.apiSecret,
    sipConfig: config.sip,
    excelFilePath: config.app.excelFilePath,
    callDelayMs: config.app.callDelayMs,
    aiAgentIdentity: config.app.aiAgentIdentity,
  });

  try {
    console.log('🚀 Starting Call Connector Agent...');
    console.log(`📊 Excel file: ${config.app.excelFilePath}`);
    console.log(`🌐 LiveKit URL: ${config.livekit.url}`);
    console.log(`📞 SIP Address: ${config.sip.address}`);
    console.log('');

    // Initialize the agent
    await agent.initialize();

    // Process command line arguments
    const args = process.argv.slice(2);

    if (args.includes('--test')) {
      // Test mode - make a single test call
      const phoneIndex = args.indexOf('--phone');
      const nameIndex = args.indexOf('--name');

      if (phoneIndex !== -1 && nameIndex !== -1) {
        const phone = args[phoneIndex + 1];
        const name = args[nameIndex + 1];

        if (phone && name) {
          await agent.testCall(phone, name);
          return;
        }
      }

      console.log('❌ Test mode requires --phone and --name parameters');
      console.log('Example: npm run start -- --test --phone "+1234567890" --name "Test User"');
      return;
    }

    if (args.includes('--list-rooms')) {
      // List active rooms
      const rooms = await agent.listActiveRooms();
      console.log(`📊 Active rooms (${rooms.length}):`);
      rooms.forEach(room => {
        console.log(`  - ${room.name} (${room.numParticipants} participants)`);
      });
      return;
    }

    if (args.includes('--list-trunks')) {
      // List SIP trunks
      const trunks = await agent.listSIPTrunks();
      console.log(`📞 SIP trunks (${trunks.length}):`);
      trunks.forEach(trunk => {
        console.log(`  - ${trunk.sipTrunkId} (${trunk.name})`);
      });
      return;
    }

    if (args.includes('--trunk-status')) {
      // Show current trunk status
      await agent.showTrunkStatus();
      return;
    }

    if (args.includes('--cleanup')) {
      // Cleanup mode
      await agent.cleanup();
      return;
    }

    // Default mode - process all customers
    await agent.processAllCustomers();

  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n👋 Shutting down gracefully...');
  process.exit(0);
});

// Run the application
main().catch(error => {
  console.error('❌ Unhandled error:', error);
  process.exit(1);
});