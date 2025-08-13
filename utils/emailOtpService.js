const nodemailer = require("nodemailer");
const User = require("../models/User");
const dotenv = require("dotenv");
const axios = require("axios");
// Generate a 6-digit OTP
const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();
dotenv.config();

// Configure email transporter
const transporter = nodemailer.createTransport({
    service: "gmail", // Use your email provider
    auth: {
        user: process.env.EMAIL, // Your email
        pass: process.env.EMAIL_PASSWORD, // App password
    },
});

// HTML Email Template
const generateEmailTemplate = (otp, email) => {
    return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border-radius: 8px; box-shadow: 0px 4px 8px rgba(0, 0, 0, 0.1); background-color: #ffffff;">
        <div style="text-align: center; padding: 10px;">
            <img src="https://your-company-logo.com/logo.png" alt="Company Logo" style="width: 100px; margin-bottom: 10px;">
            <h2 style="color: #333;">Your One-Time Password (OTP)</h2>
        </div>
        <div style="padding: 20px; text-align: center;">
            <p style="font-size: 16px; color: #555;">
                Hello, <strong>${email}</strong>,<br>
                Here is your OTP for payment verification. This code is valid for <strong>5 minutes</strong>.
            </p>
            <div style="font-size: 24px; font-weight: bold; color: #ff6b00; background: #f9f9f9; padding: 15px; display: inline-block; border-radius: 5px; margin: 20px 0;">
                ${otp}
            </div>
            <p style="font-size: 14px; color: #777;">Do not share this code with anyone.</p>
        </div>
        <div style="text-align: center; padding-top: 20px;">
            <a href="https://your-website.com" style="text-decoration: none; color: white; background: #007bff; padding: 10px 20px; border-radius: 5px; display: inline-block;">Visit Our Website</a>
        </div>
        <div style="font-size: 12px; color: #999; text-align: center; margin-top: 20px;">
            &copy; 2025 Rfid Payemt. All rights reserved.
        </div>
    </div>
    `;
};

// Function to send OTP and save in the database
const sendEmailOtp = async (email, phone) => {
  const otp = generateOtp();
  const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

  try {
    // 1. Save OTP to user
    const user = await User.findOneAndUpdate(
      { email },
      { otp, otpExpiresAt },
      { new: true }
    );
    if (!user) return false;

    // 2. Send Email
    const mailOptions = {
      from: process.env.EMAIL,
      to: email,
      subject: "Your OTP for Payment Verification",
      html: generateEmailTemplate(otp, email),
    };
    await transporter.sendMail(mailOptions);
    console.log(`✅ OTP ${otp} sent via email to ${email}`);

    // 3. Get Tabaarak Token
    const loginRes = await axios.post("https://sms.tabaarak.com/Auth/SMSLogin", {
      Name: "Rfidpay",
      Password: "Rfidpay(09)"
    });

    const token = loginRes.data?.data?.token;
    if (!token) {
      console.error("❌ Failed to retrieve Tabaarak token");
      return false;
    }

    // 4. Send SMS
    const smsMessage = `Lambarkaaga OTP waa ${otp}. Fadlan geli si aad u xaqiijiso lacag bixinta.`;
    const formattedPhone = phone.startsWith("0") ? "252" + phone.slice(1) : phone; // e.g., 0612345678 → 252612345678

    const smsRes = await axios.post(
      "https://sms.tabaarak.com/Sms/sendsms",
      {
        smsMessage,
        mobile: [formattedPhone]
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      }
    );

    if (!smsRes.data.success) {
      console.warn("⚠️ SMS failed:", smsRes.data.message);
    } else {
      console.log(`✅ OTP ${otp} sent via SMS to ${formattedPhone}`);
    }

    return true;
  } catch (error) {
    console.error("❌ Error sending OTP (email/SMS):", error.message);
    return false;
  }
};

// Function to verify OTP and set it to null after verification
const verifyEmailOtp = async (email, inputOtp) => {
    const user = await User.findOne({ email });

    if (!user || !user.otp || user.otpExpiresAt < new Date()) {
        return false; // OTP expired or invalid
    }

    if (user.otp !== inputOtp) {
        return false; // Incorrect OTP
    }

    // OTP is valid, reset it to null
    await User.findOneAndUpdate({ email }, { otp: null, otpExpiresAt: null });

    return true;
};

module.exports = { sendEmailOtp, verifyEmailOtp };
