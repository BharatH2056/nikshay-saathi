import twilio from 'twilio';

let twilioClient: any = null;
let initialized = false;

function getClient() {
  if (initialized) return twilioClient;
  
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  
  if (accountSid && authToken && !accountSid.startsWith('ACxx') && !accountSid.startsWith('ACtesting')) {
    twilioClient = twilio(accountSid, authToken);
  }
  initialized = true;
  return twilioClient;
}

export async function sendTwilioMessage(patient: any, text: string) {
  const client = getClient();
  const twilioNumber = process.env.TWILIO_PHONE_NUMBER || '+919876543210';
  const from = patient.channelPref === 'whatsapp' ? `whatsapp:${twilioNumber}` : twilioNumber;
  const to = patient.channelPref === 'whatsapp' ? `whatsapp:${patient.phone}` : patient.phone;

  if (!client) {
    console.log(`[SIMULATED MESSAGE] Sent to ${patient.fullName} (${patient.phone}) via ${patient.channelPref}: "${text}"`);
    return { sid: `sim_${Math.random().toString(36).substr(2, 9)}`, status: 'sent' };
  }

  try {
    const message = await client.messages.create({
      body: text,
      from,
      to,
    });
    return { sid: message.sid, status: 'sent' };
  } catch (e) {
    console.error(`Failed to send Twilio message to ${patient.phone}:`, e);
    return { sid: null, status: 'failed' };
  }
}

export { twilioClient };
