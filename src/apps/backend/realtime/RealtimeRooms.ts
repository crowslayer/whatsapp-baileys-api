export const RealtimeRooms = {
  instance: (instanceId: string) => `instance:${instanceId}`,

  campaign: (campaignId: string) => `campaign:${campaignId}`,
} as const;
