# Call Connector Agent

A LiveKit-powered system that automatically processes Excel files containing customer phone numbers and names, creates individual LiveKit rooms for each customer, and initiates outbound SIP calls to connect them with AI agents.

## Features

- 📊 **Excel Processing**: Reads customer data from Excel files
- 📞 **SIP Integration**: Makes outbound calls using LiveKit SIP service
- 🏠 **Room Management**: Creates and manages LiveKit rooms automatically
- 🤖 **AI Agent Integration**: Connects AI agents to customer calls
- ⚙️ **Configurable**: Fully configurable via environment variables
- 🛠️ **Multiple Modes**: Support for batch processing, test calls, and utilities

## Architecture

```
Excel Sheet → Node.js Script → LiveKit SIP Service → Phone Calls → LiveKit Rooms ← AI Agent
```

## Prerequisites

1. **LiveKit Cloud Account**: Set up at [livekit.io](https://livekit.io)
2. **SIP Provider**: Configured SIP trunk (Twilio or similar)
3. **AI Agent**: Running LiveKit AI agent
4. **Node.js**: Version 16 or higher

## Installation

1. Clone and install dependencies:
```bash
npm install
```

2. Configure environment variables (see Configuration section)

3. Prepare your Excel file with customer data

## Configuration

Create a `.env` file with the following variables:

```env
# LiveKit Configuration
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your-api-key
LIVEKIT_API_SECRET=your-api-secret

# SIP Configuration
SIP_ADDRESS=your-sip-provider.domain.com
SIP_USERNAME=your-sip-username
SIP_PASSWORD=your-sip-password
SIP_PHONE_NUMBER=+1234567890

# Optional Configuration
EXCEL_FILE_PATH=./phone-numbers.xlsx
CALL_DELAY_MS=5000
AI_AGENT_IDENTITY=ai-agent
```

## Excel File Format

### Basic Format (Required Columns)
| name   | phoneNumber   |
|--------|---------------|
| John   | +1234567890   |
| Jane   | +1987654321   |

### Enhanced Format (With Customer Metadata)
| name | phoneNumber | customer_type | account_status | purchase_history | last_contact_date | special_notes | language | timezone | preferences |
|------|-------------|---------------|----------------|------------------|-------------------|---------------|----------|----------|-------------|
| John Doe | +1234567890 | premium | active | electronics,books | 2025-08-15 | VIP customer | en-US | EST | email_contact |
| Jane Smith | +1987654321 | standard | active | clothing,home | 2025-07-20 | Interested in new products | en-US | PST | sms_contact |

### Supported Metadata Fields
- **customer_type**: `premium`, `standard`, `new` (default: `standard`)
- **account_status**: `active`, `inactive`, `suspended` (default: `active`)
- **purchase_history**: Comma-separated categories
- **last_contact_date**: ISO date string (YYYY-MM-DD)
- **special_notes**: Any special instructions for the AI agent
- **language**: Language code like `en-US`, `es-ES` (default: `en-US`)
- **timezone**: Timezone abbreviation like `EST`, `PST`
- **preferences**: Contact preferences like `email_contact`, `sms_contact`

All metadata fields are **optional** - the system works with just `name` and `phoneNumber`.

## Usage

### Basic Commands

#### Process All Customers
```bash
npm run start
```
Processes all customers in the Excel file and makes calls to each.

#### Test Single Call
```bash
npm run test-call -- --phone "+1234567890" --name "Test User"
```

#### List Active Rooms
```bash
npm run list-rooms
```

#### List SIP Trunks
```bash
npm run list-trunks
```

#### Show Trunk Status
```bash
npm run trunk-status
```

#### Cleanup
```bash
npm run cleanup
```
Removes all call-connector rooms and SIP trunks created by this agent.

### Advanced Usage

#### Custom Excel File
```bash
EXCEL_FILE_PATH=./custom-customers.xlsx npm run start
```

#### Custom Call Delay
```bash
CALL_DELAY_MS=10000 npm run start
```

## How It Works

1. **Initialization**:
   - Checks for existing reusable SIP trunk or creates one
   - Validates configuration
2. **Excel Processing**: Reads customer data from Excel file
3. **For Each Customer**:
   - Creates a unique LiveKit room
   - Generates access token for AI agent
   - Notifies AI agent to join room (placeholder - implement your integration)
   - Uses the shared SIP trunk to initiate call to customer's phone number
   - Routes call to the LiveKit room

## SIP Trunk Management

The system now uses **optimized SIP trunk management**:
- ✅ **Single Reusable Trunk**: Creates one trunk that handles all calls
- ✅ **Smart Detection**: Reuses existing trunks with matching configuration
- ✅ **Proper Cleanup**: Removes only call-connector related resources
- ✅ **Cost Efficient**: No unnecessary trunk creation per call

## Customer Metadata Integration

The system now **automatically passes rich customer context** to your AI agent through multiple channels:

### 🎯 How Metadata is Passed

1. **Participant Attributes** (Primary): Customer data attached to the SIP participant
   - Available immediately when AI agent joins the room
   - Includes customer type, purchase history, preferences, etc.

2. **Room Metadata**: Call context and session information
   - Call purpose, timing, agent persona configuration

3. **Participant Metadata**: Essential customer identification data

### 📋 What Your AI Agent Receives

```json
{
  "customer_name": "John Doe",
  "customer_phone": "+1234567890",
  "customer_type": "premium",
  "account_status": "active",
  "purchase_history": "electronics,books",
  "preferences": "email_contact",
  "language": "en-US",
  "timezone": "EST",
  "last_contact_date": "2025-08-15",
  "special_notes": "VIP customer - prefers morning calls",
  "call_initiated_at": "2025-09-27T10:30:00Z",
  "call_purpose": "customer_outreach"
}
```

## Integration with Your AI Agent

The system includes a placeholder for AI agent integration in `src/callConnectorAgent.ts`:

```typescript
private async notifyAIAgent(
  roomName: string,
  token: string,
  customer: CustomerRecord,
  customerAttributes?: any
): Promise<void> {
  // Your AI agent integration here
}
```

### Example Integration Methods

#### Webhook Integration
```typescript
await fetch('https://your-ai-agent.com/join-room', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    roomName,
    token,
    customer
  })
});
```

#### Message Queue (Redis)
```typescript
await redisClient.publish('ai-agent-rooms', JSON.stringify({
  roomName,
  token,
  customer
}));
```

## Project Structure

```
src/
├── index.ts              # Main entry point
├── config.ts             # Configuration management
├── callConnectorAgent.ts # Main orchestration class
├── roomManager.ts        # LiveKit room management
├── sipManager.ts         # SIP call management
└── excelReader.ts        # Excel file processing
```

## Error Handling

- **SIP Errors**: Logged but don't stop the batch process
- **Room Creation**: Handles existing rooms gracefully
- **Excel Errors**: Validates data and skips invalid records
- **Network Issues**: Includes retry logic for critical operations

## Monitoring and Logging

The system provides detailed console logging:

- ✅ Success indicators
- ❌ Error messages
- 📊 Progress tracking
- 🔍 Debug information

Example output:
```
🚀 Starting Call Connector Agent...
📊 Excel file: ./phone-numbers.xlsx
✓ SIP trunk initialized

[1/3] Processing: John (+1234567890)
  📝 Creating room: call-John-1695825600000
  ✓ Room created: call-John-1695825600000
  🤖 Preparing AI agent token
  📞 Making call to +1234567890
  ✅ Call initiated successfully for John
```

## Troubleshooting

### Common Issues

1. **SIP Trunk Creation Fails**
   - Check SIP credentials in `.env`
   - Verify SIP provider allows outbound calls
   - Check LiveKit SIP service status

2. **Calls Not Connecting**
   - Verify phone numbers are in correct format
   - Check SIP trunk configuration
   - Ensure sufficient calling credits/limits

3. **AI Agent Not Joining**
   - Implement the `notifyAIAgent` method
   - Check AI agent is running and accessible
   - Verify room tokens are valid

### Debug Mode

Enable verbose logging by setting:
```env
NODE_ENV=development
```

## Security Considerations

- Store credentials in environment variables only
- Use secure SIP transport (TLS) when possible
- Implement rate limiting for large customer lists
- Monitor for unusual calling patterns

## Limitations

- Maximum call duration: 5 minutes (configurable)
- SIP trunk limits apply based on your provider
- Excel file size limited by available memory
- Sequential processing (no parallel calls)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make changes with tests
4. Submit a pull request

## License

ISC License

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review LiveKit documentation
3. Check your SIP provider's documentation
4. Create an issue in the repository