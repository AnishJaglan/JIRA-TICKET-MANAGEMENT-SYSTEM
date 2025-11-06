# Quick Setup Guide

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Create Environment File

Create a file named `.env.local` in the root directory with:

```
OPENAI_API_KEY=your_openai_api_key_here
```

**To get an OpenAI API key:**
1. Go to https://platform.openai.com/
2. Sign up or log in
3. Navigate to API Keys section
4. Create a new API key
5. Copy and paste it into `.env.local`

## Step 3: Run the Development Server

```bash
npm run dev
```

The app will be available at http://localhost:3000

## Step 4: Test AI Feature

1. Click the **+** button to create a new ticket
2. Type some text like: "Fix critical bug in login system"
3. Click the **✨ Suggest** button
4. Wait for AI suggestions to appear
5. Click **Apply Suggestion** to use them

That's it! 🎉

---

**Note**: If you don't have an OpenAI API key, the app will still work but AI suggestions will fail. You can use the app without AI features.

