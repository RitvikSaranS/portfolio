import { Button, Text } from '@react-email/components';
import { EmailLayout, text } from './layout.js';

export interface SigninAlertPayload {
  /** Already formatted, e.g. "5 Dec 2026, 7:30 pm IST". */
  time: string;
  ip: string | null;
  browser: string | null;
  securityUrl: string;
}

export const signinAlertSubject = () => 'New sign-in to your site admin';

export function SigninAlertEmail({ time, ip, browser, securityUrl }: SigninAlertPayload) {
  return (
    <EmailLayout
      preview={`Password sign-in at ${time}`}
      reason="You're receiving this because password sign-ins to the ritviksaran.dev admin always send an alert."
    >
      <Text style={text.heading}>New password sign-in</Text>
      <Text style={text.body}>Someone signed in to the admin with your password.</Text>
      <Text style={text.body}>
        <strong>When:</strong> {time}
        <br />
        <strong>IP address:</strong> {ip ?? 'unknown'}
        <br />
        <strong>Browser:</strong> {browser ?? 'unknown'}
      </Text>
      <Text style={text.body}>
        Not you? Change your password now; that also signs out every other device.
      </Text>
      <Button href={securityUrl} style={text.button}>
        Review security
      </Button>
    </EmailLayout>
  );
}
