import { RoomServiceClient, AccessToken } from 'livekit-server-sdk';

export class RoomManager {
  private roomService: RoomServiceClient;
  private livekitUrl: string;
  private apiKey: string;
  private apiSecret: string;

  constructor(livekitUrl: string, apiKey: string, apiSecret: string) {
    this.livekitUrl = livekitUrl;
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.roomService = new RoomServiceClient(livekitUrl, apiKey, apiSecret);
  }

  async createRoom(roomName: string): Promise<void> {
    try {
      await this.roomService.createRoom({
        name: roomName,
        emptyTimeout: 30 * 60, // 30 minutes
        maxParticipants: 10,
        metadata: JSON.stringify({
          purpose: 'voice-call',
          created: new Date().toISOString()
        })
      });
      console.log(`✓ Room created: ${roomName}`);
    } catch (error: any) {
      if (error.message && error.message.includes('already exists')) {
        console.log(`Room ${roomName} already exists, proceeding...`);
      } else {
        console.error(`Failed to create room ${roomName}:`, error);
        throw error;
      }
    }
  }

  async generateAgentToken(roomName: string, agentIdentity: string): Promise<string> {
    const token = new AccessToken(this.apiKey, this.apiSecret, {
      identity: agentIdentity,
    });

    token.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
    });

    return await token.toJwt();
  }

  async listRooms(): Promise<any[]> {
    try {
      const rooms = await this.roomService.listRooms();
      return rooms;
    } catch (error) {
      console.error('Failed to list rooms:', error);
      throw error;
    }
  }

  async deleteRoom(roomName: string): Promise<void> {
    try {
      await this.roomService.deleteRoom(roomName);
      console.log(`✓ Room deleted: ${roomName}`);
    } catch (error) {
      console.error(`Failed to delete room ${roomName}:`, error);
      throw error;
    }
  }
}