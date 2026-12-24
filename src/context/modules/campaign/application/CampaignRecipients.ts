import { ICampaignRecipient } from '@modules/campaign/domain/CampaignAggregate';

/** Builds unique pending recipients, preserving input order and avoiding duplicate sends. */
export function toPendingRecipients(numbers: string[]): ICampaignRecipient[] {
  const seen = new Set<string>();
  const recipients: ICampaignRecipient[] = [];

  for (const raw of numbers) {
    const jid = raw.trim();
    if (!jid || seen.has(jid)) continue;
    seen.add(jid);
    recipients.push({ jid, status: 'pending', attempts: 0, lastError: null });
  }

  return recipients;
}
