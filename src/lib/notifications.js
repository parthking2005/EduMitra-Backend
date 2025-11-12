/**
 * Notification Service
 * Supports WhatsApp via Twilio and SMS (stub)
 */

// Check if Twilio is configured
const isTwilioConfigured = () => {
  return !!(
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_WHATSAPP_FROM
  );
};

let twilioClient = null;

// Initialize Twilio client if credentials are available
const initTwilio = () => {
  if (isTwilioConfigured() && !twilioClient) {
    try {
      const twilio = require('twilio');
      twilioClient = twilio(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
      );
      console.log('Twilio client initialized successfully');
    } catch (error) {
      console.error('Failed to initialize Twilio:', error.message);
      console.log('Falling back to stub mode');
    }
  }
};

// Initialize on module load
initTwilio();

/**
 * Send WhatsApp message
 * @param {string} phone - Phone number (with country code, e.g., +1234567890)
 * @param {string} message - Message to send
 * @returns {Promise<{success: boolean, messageId?: string, error?: string}>}
 */
const sendWhatsApp = async (phone, message) => {
  try {
    // Validate phone number
    if (!phone || !message) {
      return {
        success: false,
        error: 'Phone number and message are required',
      };
    }

    // Normalize phone number (ensure it starts with +)
    const normalizedPhone = phone.startsWith('+') ? phone : `+${phone}`;

    // If Twilio is configured, use it
    if (twilioClient && isTwilioConfigured()) {
      try {
        const twilioFrom = process.env.TWILIO_WHATSAPP_FROM; // e.g., whatsapp:+14155238886
        const to = `whatsapp:${normalizedPhone}`;

        const result = await twilioClient.messages.create({
          from: twilioFrom,
          to: to,
          body: message,
        });

        console.log(`WhatsApp sent to ${phone}: ${result.sid}`);
        return {
          success: true,
          messageId: result.sid,
        };
      } catch (twilioError) {
        console.error('Twilio error:', twilioError.message);
        return {
          success: false,
          error: twilioError.message,
        };
      }
    } else {
      // Stub mode - just log the message
      console.log('='.repeat(60));
      console.log('📱 WHATSAPP MESSAGE (STUB MODE)');
      console.log('='.repeat(60));
      console.log(`To: ${normalizedPhone}`);
      console.log(`Message: ${message}`);
      console.log('='.repeat(60));
      console.log('💡 To enable real WhatsApp messages:');
      console.log('   1. Set TWILIO_ACCOUNT_SID in .env');
      console.log('   2. Set TWILIO_AUTH_TOKEN in .env');
      console.log('   3. Set TWILIO_WHATSAPP_FROM in .env (e.g., whatsapp:+14155238886)');
      console.log('   4. Install twilio: npm install twilio');
      console.log('='.repeat(60));

      return {
        success: true,
        messageId: `stub-${Date.now()}`,
      };
    }
  } catch (error) {
    console.error('Send WhatsApp error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Send SMS message (stub implementation)
 * @param {string} phone - Phone number
 * @param {string} message - Message to send
 * @returns {Promise<{success: boolean, messageId?: string, error?: string}>}
 */
const sendSMS = async (phone, message) => {
  try {
    if (!phone || !message) {
      return {
        success: false,
        error: 'Phone number and message are required',
      };
    }

    const normalizedPhone = phone.startsWith('+') ? phone : `+${phone}`;

    // Stub implementation
    console.log('='.repeat(60));
    console.log('📱 SMS MESSAGE (STUB MODE)');
    console.log('='.repeat(60));
    console.log(`To: ${normalizedPhone}`);
    console.log(`Message: ${message}`);
    console.log('='.repeat(60));
    console.log('💡 SMS functionality is currently in stub mode');
    console.log('='.repeat(60));

    return {
      success: true,
      messageId: `sms-stub-${Date.now()}`,
    };
  } catch (error) {
    console.error('Send SMS error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Send bulk WhatsApp messages
 * @param {Array<{phone: string, message: string}>} messages - Array of messages
 * @returns {Promise<Array<{phone: string, success: boolean, error?: string}>>}
 */
const sendBulkWhatsApp = async (messages) => {
  const results = [];
  
  for (const msg of messages) {
    const result = await sendWhatsApp(msg.phone, msg.message);
    results.push({
      phone: msg.phone,
      success: result.success,
      error: result.error,
      messageId: result.messageId,
    });
    
    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  return results;
};

module.exports = {
  sendWhatsApp,
  sendSMS,
  sendBulkWhatsApp,
  isTwilioConfigured,
};

