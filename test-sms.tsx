import twilio from 'twilio';
import dotenv from 'dotenv';

dotenv.config();

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

async function testSMS() {
  try {
    const message = await client.messages.create({
      body: 'Test from FlyerFi!',
      from: process.env.TWILIO_PHONE_NUMBER,
      to: '+1YOUR_PHONE_NUMBER' // ← Put your real phone here
    });

    console.log('✅ SMS Sent successfully!');
    console.log('Message SID:', message.sid);
    console.log('Status:', message.status);
  } catch (error) {
    console.error('❌ Error sending SMS:', error);
  }
}

testSMS();