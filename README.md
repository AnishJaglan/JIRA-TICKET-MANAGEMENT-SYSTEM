# JIRA Ticket Management System - AI-Powered ✨

A modern, AI-powered task management system built with Next.js and OpenAI. Create, manage, and organize your tickets with intelligent AI suggestions for priority and task refinement.

## 🚀 Features

### Core Features
- **Create Tickets**: Add new tasks with unique IDs and manage them efficiently
- **Priority System**: Set priority levels (High, Medium, Low, None) with color coding
- **Edit & Lock**: Lock/unlock tickets to control editability
- **Filtering**: Filter tickets by priority or search by content
- **Sorting**: Sort tickets by deadline or priority
- **Local Storage**: All tickets are saved locally in your browser
- **Dark Mode**: Toggle between light and dark themes
- **Responsive Design**: Works seamlessly on desktop and mobile devices

### AI-Powered Features 🤖
- **Smart Suggestions**: Get AI-powered suggestions for task titles and priorities
- **Priority Detection**: AI analyzes your task description and suggests appropriate priority
- **Title Refinement**: Automatically refine and optimize your task titles
- **Reasoning**: See why the AI suggested a particular priority

## 📋 Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- OpenAI API key ([Get one here](https://platform.openai.com/api-keys))

## 🛠️ Installation

### 1. Install Dependencies

```bash
npm install
# or
yarn install
```

### 2. Set Up Environment Variables

Create a `.env.local` file in the root directory:

```bash
OPENAI_API_KEY=your_openai_api_key_here
```

**Important**: Replace `your_openai_api_key_here` with your actual OpenAI API key.

### 3. Run the Development Server

```bash
npm run dev
# or
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to see the application.

## 📁 Project Structure

```
├── pages/
│   ├── api/
│   │   └── suggest.js      # OpenAI API route handler
│   ├── _app.js             # Next.js app wrapper
│   └── index.js            # Main page component
├── styles/
│   └── globals.css         # Global styles
├── components/             # React components (if needed)
├── .env.local              # Environment variables (not committed)
├── .gitignore
├── next.config.js
├── package.json
└── README.md
```

## 🎯 Usage

### Creating a Ticket

1. Click the **+** button in the toolbar
2. Enter your task description in the textarea
3. (Optional) Click **✨ Suggest** to get AI-powered suggestions
4. Set a due date if needed
5. Choose a priority color
6. Press **Shift** or click outside to create the ticket

### AI Suggestions

1. Enter some text describing your task
2. Click the **✨ Suggest** button
3. Review the AI's suggestions:
   - **Refined Title**: An optimized task title
   - **Priority**: Suggested priority level (High/Medium/Low/None)
   - **Reasoning**: Explanation for the priority suggestion
4. Click **Apply Suggestion** to use the AI's recommendations
5. Or click **Dismiss** to ignore the suggestion

### Managing Tickets

- **Edit**: Unlock a ticket (click the lock icon) to edit its content
- **Change Priority**: Click the colored bar at the top of a ticket to cycle through priorities
- **Delete**: Enable remove mode (click the X button) and click on tickets to delete them
- **Filter**: Click on priority filter buttons to filter tickets
- **Search**: Use the search bar to find tickets by content
- **Sort**: Use "Sort by Deadline" or "Sort by Priority" buttons

## 🔧 Configuration

### OpenAI Model

The default model is `gpt-3.5-turbo`. You can change it in `pages/api/suggest.js`:

```javascript
model: "gpt-4", // or any other model
```

### Customization

- **Colors**: Modify priority colors in `styles/globals.css`
- **AI Prompt**: Customize the AI prompt in `pages/api/suggest.js`
- **Styling**: All styles are in `styles/globals.css`

## 🚢 Production Deployment

### Build for Production

```bash
npm run build
npm start
```

### Deploy to Vercel (Recommended)

1. Push your code to GitHub
2. Import your repository to [Vercel](https://vercel.com)
3. Add your `OPENAI_API_KEY` in Vercel's environment variables
4. Deploy!

### Other Platforms

This Next.js app can be deployed to:
- **Vercel** (Recommended for Next.js)
- **Netlify**
- **AWS Amplify**
- **Railway**
- **Heroku**

Remember to set the `OPENAI_API_KEY` environment variable in your deployment platform.

## 🐛 Troubleshooting

### AI Suggestions Not Working

1. **Check API Key**: Ensure your `.env.local` file contains a valid OpenAI API key
2. **Check API Key Format**: The key should start with `sk-`
3. **Check Console**: Open browser console for error messages
4. **Check API Quota**: Ensure your OpenAI account has available credits

### Tickets Not Saving

- Check browser localStorage is enabled
- Clear browser cache and try again
- Check browser console for errors

### Build Errors

- Ensure all dependencies are installed: `npm install`
- Clear `.next` folder: `rm -rf .next`
- Rebuild: `npm run build`

## 📝 Notes

- Tickets are stored in browser localStorage
- Dark mode preference is saved in localStorage
- AI suggestions require an active internet connection
- OpenAI API usage may incur costs (check your OpenAI account)

## 🤝 Contributing

Feel free to submit issues and enhancement requests!

## 📄 License

This project is open source and available under the MIT License.

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- Powered by [OpenAI](https://openai.com/)
- Icons from [Font Awesome](https://fontawesome.com/)
- Fonts from [Google Fonts](https://fonts.google.com/)

---

**Made with ❤️ using Next.js and OpenAI**
