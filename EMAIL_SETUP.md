# Email Setup Guide for Gmail

## 📧 Gmail App Password Setup

**Yes, you need to use an App Password for Gmail**, especially if you have 2-Step Verification enabled.

### Step 1: Enable 2-Step Verification (If not already enabled)

1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Under "Signing in to Google", click **2-Step Verification**
3. Follow the prompts to enable it

### Step 2: Generate an App Password

1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Under "Signing in to Google", click **App passwords**
   - If you don't see this option, make sure 2-Step Verification is enabled
3. Select **Mail** as the app
4. Select **Other (Custom name)** as the device and type "JIRA Ticket System"
5. Click **Generate**
6. **Copy the 16-character password** (it will be displayed like: `xxxx xxxx xxxx xxxx`)

### Step 3: Update .env.local

```env
EMAIL_USER=yourgmail@gmail.com
EMAIL_PASS=xxxxxxxxxxxxxxxx
OPENAI_API_KEY=sk-xxxx
```

**Important Notes:**
- ✅ **Remove all spaces** from the app password (e.g., `xxxx xxxx xxxx xxxx` becomes `xxxxxxxxxxxxxxxx`)
- ✅ Use your full Gmail address for `EMAIL_USER`
- ✅ The app password is 16 characters (no spaces when pasted)
- ❌ **DO NOT** use your regular Gmail password
- ❌ **DO NOT** include spaces in the password

### Step 4: Verify Email Works

Test the email functionality by:
1. Running the dev server: `npm run dev`
2. Testing the reminder endpoint: `POST /api/reminder`
3. Testing the summary endpoint: `GET /api/summary`

## 🔒 Security Best Practices

- ✅ Never commit `.env.local` to git (already in `.gitignore`)
- ✅ Keep your app password secure
- ✅ If compromised, revoke and generate a new app password
- ✅ Use a dedicated app password for each application

## 🐛 Troubleshooting

### Error: "Invalid login" or "Authentication failed"
- Check that 2-Step Verification is enabled
- Verify you're using an App Password, not your regular password
- Make sure there are **no spaces** in the password
- Verify the email address is correct

### Error: "Less secure app access"
- Modern Gmail requires App Passwords, not "Less secure app access"
- Make sure you're using an App Password from Google Account Security

### Email not sending
- Check your internet connection
- Verify the `.env.local` file is in the project root
- Restart the dev server after updating `.env.local`
- Check server logs for error messages

