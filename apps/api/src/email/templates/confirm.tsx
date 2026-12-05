import { Button, Text } from '@react-email/components';
import { EmailLayout, text } from './layout.js';

export interface ConfirmPayload {
  confirmUrl: string;
  expiresInHours: number;
}

export const confirmSubject = () => 'Confirm your subscription';

export function ConfirmEmail({ confirmUrl, expiresInHours }: ConfirmPayload) {
  return (
    <EmailLayout
      preview="One click to confirm your subscription."
      reason="You're receiving this because this address was entered in the signup form on ritviksaran.dev."
    >
      <Text style={text.heading}>One click to confirm</Text>
      <Text style={text.body}>
        Thanks for subscribing! Confirm your address and I&apos;ll email you when I publish a new
        post or project. Nothing else.
      </Text>
      <Button href={confirmUrl} style={text.button}>
        Confirm subscription
      </Button>
      <Text style={{ ...text.small, marginTop: 20 }}>
        The link works for {expiresInHours} hours. If you didn&apos;t sign up, ignore this email and
        you won&apos;t hear from me again.
      </Text>
    </EmailLayout>
  );
}
