const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const QRCode = require('qrcode');
const auth = require('../middleware/auth');
const Order = require('../models/Order');
const Event = require('../models/Event');

// Create reusable transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

// @route   POST /api/email/send-ticket
// @desc    Send ticket email to ticket holder
// @access  Private
router.post('/send-ticket', auth, async (req, res) => {
  try {
    const { orderNumber } = req.body;

    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return res.status(500).json({ error: 'Email service is not configured. Please set SMTP_USER and SMTP_PASS in your .env file.' });
    }

    // Get order with populated data
    const order = await Order.findOne({ orderNumber })
      .populate('userId', 'name email')
      .populate('eventId');

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Verify the requesting user owns this order
    if (order.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const event = order.eventId;
    const user = order.userId;

    // Generate QR code as base64 for embedding in email
    const qrData = JSON.stringify({
      orderNumber: order.orderNumber,
      eventId: event._id,
      timestamp: Date.now()
    });
    const qrCodeBase64 = await QRCode.toDataURL(qrData, { width: 200 });

    const eventDate = new Date(event.date).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    // Build HTML email
    const htmlEmail = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin:0; padding:0; background-color:#0A0A0A; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0A0A0A; padding: 40px 20px;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px; width:100%;">
              
              <!-- Logo Header -->
              <tr>
                <td align="center" style="padding-bottom: 30px;">
                  <h1 style="color:#FFD700; font-size:28px; margin:0;">🎫 TIKITI AFRICA</h1>
                  <p style="color:#999; font-size:14px; margin:8px 0 0;">Your ticket is ready!</p>
                </td>
              </tr>

              <!-- Ticket Card -->
              <tr>
                <td>
                  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#1A1A1A; border-radius:16px; overflow:hidden; border: 2px solid rgba(255,215,0,0.3);">
                    
                    <!-- Gold Header -->
                    <tr>
                      <td style="background: linear-gradient(to right, #FFD700, #FBBF24); padding: 20px 30px;">
                        <table width="100%" cellpadding="0" cellspacing="0">
                          <tr>
                            <td>
                              <span style="font-size:20px; font-weight:bold; color:#0A0A0A;">🎫 TIKITI AFRICA</span>
                            </td>
                            <td align="right">
                              <span style="background-color:#0A0A0A; color:#FFD700; padding:6px 16px; border-radius:20px; font-size:12px; font-weight:bold;">
                                ${order.status.toUpperCase()}
                              </span>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>

                    <!-- Ticket Body -->
                    <tr>
                      <td style="padding: 30px;">
                        <h2 style="color:#FFFFFF; font-size:24px; margin:0 0 10px;">${event.title}</h2>
                        <p style="color:#999; font-size:14px; margin:0 0 25px; line-height:1.6;">
                          ${event.description ? event.description.substring(0, 200) + '...' : ''}
                        </p>

                        <table width="100%" cellpadding="0" cellspacing="0">
                          <tr>
                            <!-- Event Details -->
                            <td valign="top" style="width:60%; padding-right:20px;">
                              <table cellpadding="0" cellspacing="0">
                                <tr>
                                  <td style="padding-bottom:15px;">
                                    <p style="color:#FFD700; font-size:12px; margin:0 0 4px;">📅 Date & Time</p>
                                    <p style="color:#FFFFFF; font-size:14px; font-weight:bold; margin:0;">${eventDate}</p>
                                  </td>
                                </tr>
                                <tr>
                                  <td style="padding-bottom:15px;">
                                    <p style="color:#FFD700; font-size:12px; margin:0 0 4px;">📍 Location</p>
                                    <p style="color:#FFFFFF; font-size:14px; font-weight:bold; margin:0;">${event.location}</p>
                                  </td>
                                </tr>
                                <tr>
                                  <td style="padding-bottom:15px;">
                                    <p style="color:#FFD700; font-size:12px; margin:0 0 4px;">🎟️ Order Number</p>
                                    <p style="color:#FFFFFF; font-size:14px; font-weight:bold; margin:0;">${order.orderNumber}</p>
                                  </td>
                                </tr>
                              </table>

                              <!-- Ticket Holder -->
                              <div style="border-top: 1px solid rgba(255,215,0,0.2); padding-top:15px; margin-top:5px;">
                                <p style="color:#999; font-size:12px; margin:0 0 4px;">Ticket Holder</p>
                                <p style="color:#FFFFFF; font-size:14px; font-weight:bold; margin:0;">${user.name}</p>
                                <p style="color:#999; font-size:12px; margin:4px 0 0;">${user.email}</p>
                              </div>
                            </td>

                            <!-- QR Code -->
                            <td valign="top" align="center" style="width:40%; border-left: 1px solid rgba(255,215,0,0.2); padding-left:20px;">
                              <div style="background:#FFFFFF; padding:12px; border-radius:12px; display:inline-block;">
                                <img src="${qrCodeBase64}" alt="QR Code" width="160" height="160" style="display:block;" />
                              </div>
                              <p style="color:#999; font-size:11px; text-align:center; margin:10px 0 0;">
                                Scan at the venue for entry
                              </p>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                      <td style="background-color:rgba(0,0,0,0.3); border-top:1px solid rgba(255,215,0,0.2); padding:15px 30px;">
                        <p style="color:#666; font-size:12px; margin:0; text-align:center;">
                          © ${new Date().getFullYear()} Tikiti Africa. All rights reserved.
                        </p>
                      </td>
                    </tr>

                  </table>
                </td>
              </tr>

              <!-- Bottom Text -->
              <tr>
                <td align="center" style="padding-top:25px;">
                  <p style="color:#666; font-size:12px; margin:0;">
                    This email was sent to ${user.email} because you purchased a ticket on Tikiti Africa.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
    `;

    // Send email
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"Tikiti Africa" <${process.env.SMTP_USER}>`,
      to: user.email,
      subject: `🎫 Your Ticket for ${event.title} - Order #${order.orderNumber}`,
      html: htmlEmail,
    });

    res.json({ success: true, message: `Ticket sent to ${user.email}` });
  } catch (error) {
    console.error('Email error:', error);
    res.status(500).json({ error: 'Failed to send email. Please try again.' });
  }
});

module.exports = router;
