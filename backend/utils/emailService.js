const nodemailer = require('nodemailer');

// ─── Create transporter ───────────────────────────────────────
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ─── Verify connection on startup ─────────────────────────────
transporter.verify((error) => {
  if (error) {
    console.error('❌ Email service error:', error.message);
  } else {
    console.log('✅ Email service ready');
  }
});

// ─── Common email styles ──────────────────────────────────────
const emailWrapper = (content) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: Inter, -apple-system, sans-serif;
      background: #f1f5f9;
      margin: 0;
      padding: 20px;
    }
    .container {
      max-width: 560px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(0,0,0,0.08);
    }
    .header {
      padding: 32px 40px 24px;
      text-align: center;
    }
    .logo {
      font-size: 22px;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: -0.5px;
    }
    .logo span { color: #0ea5e9; }
    .badge {
      display: inline-block;
      font-size: 11px;
      padding: 3px 10px;
      border-radius: 20px;
      font-weight: 500;
      margin-top: 6px;
    }
    .body {
      padding: 0 40px 32px;
    }
    h2 {
      font-size: 20px;
      font-weight: 600;
      color: #0f172a;
      margin: 0 0 10px;
    }
    p {
      font-size: 14px;
      color: #475569;
      line-height: 1.7;
      margin: 0 0 16px;
    }
    .info-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 16px 20px;
      margin: 20px 0;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      padding: 5px 0;
      border-bottom: 1px solid #e2e8f0;
    }
    .info-row:last-child { border-bottom: none; }
    .info-label { color: #94a3b8; }
    .info-value { color: #0f172a; font-weight: 500; }
    .btn {
      display: inline-block;
      padding: 13px 28px;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      margin: 8px 0;
    }
    .footer {
      background: #f8fafc;
      padding: 20px 40px;
      text-align: center;
      border-top: 1px solid #e2e8f0;
    }
    .footer p {
      font-size: 12px;
      color: #94a3b8;
      margin: 0;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">Medi<span>Track</span> Lite</div>
      <p style="font-size:12px;color:#94a3b8;margin:6px 0 0;">Secure Patient-Driven Health Records</p>
    </div>
    ${content}
    <div class="footer">
      <p>This email was sent by MediTrack Lite · JSS Academy of Technical Education, Noida</p>
      <p style="margin-top:4px;">Do not reply to this email · For support contact admin</p>
    </div>
  </div>
</body>
</html>
`;

// ─── 1. Send Approval Email ───────────────────────────────────
const sendApprovalEmail = async (doctor) => {
  const content = `
    <div class="body">
      <div style="text-align:center;margin-bottom:24px;">
        <div style="width:56px;height:56px;background:#dcfce7;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:24px;">
          ✅
        </div>
      </div>
      
      <h2>Your Account Has Been Verified!</h2>
      <p>Congratulations, <strong>${doctor.name}</strong>! Your doctor account on MediTrack Lite has been reviewed and <strong style="color:#16a34a;">approved</strong> by our admin team.</p>
      
      <div class="info-box">
        <div class="info-row">
          <span class="info-label">Name</span>
          <span class="info-value">${doctor.name}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Email</span>
          <span class="info-value">${doctor.email}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Specialization</span>
          <span class="info-value">${doctor.specialization}</span>
        </div>
        <div class="info-row">
          <span class="info-label">License Number</span>
          <span class="info-value">${doctor.licenseNumber}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Status</span>
          <span class="info-value" style="color:#16a34a;">✓ Verified</span>
        </div>
      </div>

      <p>You can now log in to your MediTrack Lite doctor account and:</p>
      <ul style="font-size:14px;color:#475569;line-height:2;padding-left:20px;margin:0 0 16px;">
        <li>View medical records shared by patients</li>
        <li>Add diagnosis notes to shared records</li>
        <li>Manage your patient interactions</li>
      </ul>

      <div style="text-align:center;margin-top:24px;">
        <a href="${process.env.FRONTEND_URL}/login" class="btn" 
           style="background:#0ea5e9;color:#ffffff;">
          Login to Your Account →
        </a>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from:    process.env.EMAIL_FROM,
    to:      doctor.email,
    subject: '✅ MediTrack Lite — Your Doctor Account is Verified',
    html:    emailWrapper(content),
  });

  console.log(`✅ Approval email sent to ${doctor.email}`);
};

// ─── 2. Send Rejection Email ──────────────────────────────────
const sendRejectionEmail = async (doctor, reason) => {
  const content = `
    <div class="body">
      <div style="text-align:center;margin-bottom:24px;">
        <div style="width:56px;height:56px;background:#fee2e2;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:24px;">
          ❌
        </div>
      </div>

      <h2>Account Verification Unsuccessful</h2>
      <p>Dear <strong>${doctor.name}</strong>, unfortunately your doctor account registration on MediTrack Lite could not be verified at this time.</p>

      <div class="info-box" style="border-color:#fca5a5;background:#fff7f7;">
        <div class="info-row">
          <span class="info-label">Name</span>
          <span class="info-value">${doctor.name}</span>
        </div>
        <div class="info-row">
          <span class="info-label">License Number</span>
          <span class="info-value">${doctor.licenseNumber || 'Not provided'}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Status</span>
          <span class="info-value" style="color:#dc2626;">✗ Not Verified</span>
        </div>
        <div class="info-row">
          <span class="info-label">Reason</span>
          <span class="info-value" style="color:#dc2626;">${reason || 'License verification failed'}</span>
        </div>
      </div>

      <p>If you believe this is a mistake or want to re-register with correct credentials, you may contact the administrator or register again with valid information.</p>

      <div style="padding:14px 18px;background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;margin:16px 0;">
        <p style="margin:0;color:#92400e;font-size:13px;">
          <strong>Common reasons for rejection:</strong><br/>
          • Invalid or unrecognized Medical Council of India (MCI) license number<br/>
          • License number format incorrect (should be MCI-XXXXX)<br/>
          • Specialization mismatch with license records<br/>
          • Incomplete registration information
        </p>
      </div>

      <div style="text-align:center;margin-top:24px;">
        <a href="${process.env.FRONTEND_URL}/register" class="btn"
           style="background:#f1f5f9;color:#0f172a;border:1px solid #e2e8f0;">
          Re-register with Correct Details
        </a>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from:    process.env.EMAIL_FROM,
    to:      doctor.email,
    subject: '❌ MediTrack Lite — Account Verification Unsuccessful',
    html:    emailWrapper(content),
  });

  console.log(`📧 Rejection email sent to ${doctor.email}`);
};

// ─── 3. Send Registration Received Email ─────────────────────
// Sent immediately when doctor registers
const sendRegistrationEmail = async (doctor) => {
  const content = `
    <div class="body">
      <div style="text-align:center;margin-bottom:24px;">
        <div style="width:56px;height:56px;background:#e0f2fe;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:24px;">
          🔍
        </div>
      </div>

      <h2>Registration Received — Under Review</h2>
      <p>Hello <strong>${doctor.name}</strong>, your doctor account registration on MediTrack Lite has been received and is currently under admin review.</p>

      <div class="info-box">
        <div class="info-row">
          <span class="info-label">Name</span>
          <span class="info-value">${doctor.name}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Email</span>
          <span class="info-value">${doctor.email}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Specialization</span>
          <span class="info-value">${doctor.specialization}</span>
        </div>
        <div class="info-row">
          <span class="info-label">License Number</span>
          <span class="info-value">${doctor.licenseNumber}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Status</span>
          <span class="info-value" style="color:#d97706;">⏳ Pending Review</span>
        </div>
      </div>

      <p>Our admin team will verify your Medical Council of India license number and credentials. You will receive another email once the review is complete.</p>
      <p>Typical review time: <strong>24–48 hours</strong></p>

      <div style="padding:14px 18px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:10px;margin:16px 0;">
        <p style="margin:0;color:#0369a1;font-size:13px;">
          Please do not attempt to login until you receive your verification email. 
          Unverified accounts cannot access the doctor dashboard.
        </p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from:    process.env.EMAIL_FROM,
    to:      doctor.email,
    subject: '🔍 MediTrack Lite — Registration Received, Under Review',
    html:    emailWrapper(content),
  });

  console.log(`📧 Registration email sent to ${doctor.email}`);
};

module.exports = {
  sendApprovalEmail,
  sendRejectionEmail,
  sendRegistrationEmail,
};