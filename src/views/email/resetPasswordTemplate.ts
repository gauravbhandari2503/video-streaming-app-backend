export const getResetPasswordEmail = (resetUrl: string) => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Password</title>
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      line-height: 1.6;
      margin: 0;
      padding: 0;
      background-color: #f4f4f4;
    }
    .container {
      max-width: 600px;
      margin: 20px auto;
      background-color: #ffffff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 0 20px rgba(0, 0, 0, 0.05);
    }
    .header {
      background-color: #2c3e50;
      padding: 30px;
      text-align: center;
    }
    .header h1 {
      color: #ffffff;
      margin: 0;
      font-size: 24px;
      font-weight: 600;
    }
    .content {
      padding: 40px;
      color: #333333;
    }
    .message {
      margin-bottom: 30px;
      font-size: 16px;
    }
    .button-container {
      text-align: center;
      margin: 35px 0;
    }
    .button {
      background-color: #3498db;
      color: #ffffff !important;
      padding: 14px 28px;
      text-decoration: none;
      border-radius: 5px;
      font-weight: bold;
      font-size: 16px;
      display: inline-block;
      transition: background-color 0.3s ease;
    }
    .button:hover {
      background-color: #2980b9;
    }
    .link-fallback {
      font-size: 14px;
      color: #7f8c8d;
      margin-top: 30px;
      word-break: break-all;
    }
    .footer {
      background-color: #ecf0f1;
      padding: 20px;
      text-align: center;
      font-size: 12px;
      color: #7f8c8d;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>StreamApp</h1>
    </div>
    <div class="content">
      <p class="message">Hello,</p>
      <p class="message">We received a request to reset your password for your StreamApp account. If you didn't make this request, you can safely ignore this email.</p>
      
      <div class="button-container">
        <a href="${resetUrl}" class="button">Reset Password</a>
      </div>

      <p class="message">This link will expire in 1 hour.</p>

      <div class="link-fallback">
        <p>If the button doesn't work, copy and paste this link into your browser:</p>
        <p><a href="${resetUrl}">${resetUrl}</a></p>
      </div>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} StreamApp. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
  `;
};
