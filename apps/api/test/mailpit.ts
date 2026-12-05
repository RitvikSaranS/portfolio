/** Reads what the API sent, from Mailpit's API (docker-compose `mail`). */
const MAILPIT = 'http://localhost:8025/api/v1';

export interface MailpitMessage {
  ID: string;
  Subject: string;
  To: { Address: string }[];
}

export async function messagesTo(address: string): Promise<MailpitMessage[]> {
  const response = await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:"${address}"`)}`);
  return ((await response.json()) as { messages: MailpitMessage[] }).messages;
}

export async function messageBody(id: string): Promise<{ HTML: string; Text: string }> {
  return (await fetch(`${MAILPIT}/message/${id}`)).json() as Promise<{
    HTML: string;
    Text: string;
  }>;
}

export async function messageHeaders(id: string): Promise<Record<string, string[]>> {
  return (await fetch(`${MAILPIT}/message/${id}/headers`)).json() as Promise<
    Record<string, string[]>
  >;
}
