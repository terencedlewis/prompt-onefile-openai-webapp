# prompt-onefile-openai-webapp

A minimal single-page web app that sends a prompt to OpenAI and shows the response.

## Features

- Single page UI
- Input box
- Submit button
- OpenAI API call
- Output section
- Minimal setup (no auth, no database)

## Tech

- Node.js
- Express
- OpenAI Node SDK

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Set your API key

```bash
export OPENAI_API_KEY="your_openai_api_key"
```

### 3. Start the app

```bash
npm start
```

### 4. Open in browser

- http://localhost:3000

## Project Structure

- `app.js`: Server + single-page UI + API endpoint
- `package.json`: Scripts and dependencies

## Notes

- If `OPENAI_API_KEY` is missing, the UI still loads, but API requests return a clear error message.
- Known noisy browser-extension error (`mgt.clearMarks is not a function`) is ignored on the client so it does not break UX.

## Troubleshooting

### Error: Server is missing OPENAI_API_KEY

Set the key and restart:

```bash
export OPENAI_API_KEY="your_openai_api_key"
npm start
```

### localhost refused to connect

Make sure the server is running from this project folder:

```bash
npm start
```

## License

MIT
