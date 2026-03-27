// app.js
// Run this with: node app.js
// Requires express: npm install express

const express = require('express');
const app = express();
app.use(express.json());

// ==========================================
// 🧠 1. MEMORY ENGINE (In-Memory Database)
// ==========================================
// In a single-file setup, we use a Javascript object instead of MongoDB.
const memoryDB = {}; 

const getUser = (sessionId) => {
    if (!memoryDB[sessionId]) {
        memoryDB[sessionId] = { 
            name: null, 
            history: [], 
            step: 'init' // Tracks the First Experience Flow
        };
    }
    return memoryDB[sessionId];
};

// ==========================================
// 🤖 2. AI CORE & PROMPT SYSTEM
// ==========================================
// Replace this mock function with your actual LLM API call (e.g., Gemini API)
async function callLLM(systemPrompt, userMessage, history) {
    // This is a simulated AI response for the single-file demo.
    // In production, send `systemPrompt`, `history`, and `userMessage` to your AI provider.
    return `I hear you, and it sounds like things feel a bit heavy right now. \n\nIt takes courage to acknowledge that. \n\nHow long have you been feeling this way?\n\nWhat do you need right now?\n[ Emotional Support 🤝 ]   [ Real Solutions 🧠 ]`;
}

// ==========================================
// ⚙️ 3. BACKEND SYSTEM & LOGIC
// ==========================================
app.post('/api/chat', async (req, res) => {
    const { sessionId, message, intent } = req.body;
    const user = getUser(sessionId);
    
    let responseText = "";

    // FIRST EXPERIENCE FLOW
    if (user.step === 'init') {
        responseText = "Hey… I’m really glad you’re here 😊\nBefore we start, can I know your name?";
        user.step = 'awaiting_name';
    } 
    else if (user.step === 'awaiting_name') {
        user.name = message.split(' ').pop(); // Naive name extraction
        responseText = `Thanks, ${user.name}.\nTake your time… I’m here with you.\n\nTell me… what’s been on your mind lately?`;
        user.step = 'active';
    } 
    // ACTIVE CONVERSATION FLOW
    else {
        // Safety Intervention Check
        const dangerWords = ['give up', 'end it', 'die'];
        const isCrisis = dangerWords.some(w => message.toLowerCase().includes(w));
        
        if (isCrisis) {
            responseText = `I’m really sorry you’re feeling this way, ${user.name}...\n\nThat kind of heaviness isn’t something you should carry alone. I’m here with you.\n\nIf you can, tell me what’s making things feel this overwhelming. And please, consider reaching out to a helpline. You don't have to do this alone.`;
        } else {
            // Contextual AI Generation
            const systemPrompt = `You are a calm, mature, human-like companion. User's name is ${user.name}. Acknowledge, reflect emotion, speak naturally, ask an open question, and END with the exact interactive choices.`;
            
            const contextMessage = intent ? `[User selected: ${intent}] ${message}` : message;
            responseText = await callLLM(systemPrompt, contextMessage, user.history);
        }
    }

    // Save to memory
    user.history.push({ role: 'user', content: message });
    user.history.push({ role: 'assistant', content: responseText });

    res.json({ reply: responseText });
});

// ==========================================
// 🎨 4. FRONTEND SYSTEM (Served as a String)
// ==========================================
const htmlUI = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Companion</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        body { background-color: #0f172a; color: #e2e8f0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
        .typing-indicator::after { content: '...'; animation: typing 1.5s infinite; }
        @keyframes typing { 0% { content: '.'; } 33% { content: '..'; } 66% { content: '...'; } }
    </style>
</head>
<body class="h-screen flex flex-col items-center justify-center p-4">

    <div class="w-full max-w-2xl h-[85vh] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div id="chat-box" class="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col">
            </div>

        <div class="p-4 bg-slate-900 border-t border-slate-800">
            <form id="chat-form" class="flex gap-3">
                <input type="text" id="user-input" autocomplete="off" placeholder="Type here... no pressure." 
                       class="flex-1 bg-slate-800 text-white rounded-full px-6 py-3 focus:outline-none focus:ring-2 focus:ring-slate-600 transition-all shadow-inner">
                <button type="submit" class="bg-slate-700 hover:bg-slate-600 text-white rounded-full px-6 py-3 font-medium transition-all shadow-md">
                    Send
                </button>
            </form>
        </div>
    </div>

    <script>
        const sessionId = Math.random().toString(36).substring(7); // Simple session ID
        const chatBox = document.getElementById('chat-box');
        const form = document.getElementById('chat-form');
        const input = document.getElementById('user-input');

        // Helper to add messages to UI
        function appendMessage(role, text) {
            const div = document.createElement('div');
            div.className = \`max-w-[80%] p-4 rounded-2xl leading-relaxed whitespace-pre-wrap shadow-sm \${
                role === 'user' 
                ? 'bg-slate-700 text-slate-100 self-end rounded-br-none' 
                : 'bg-slate-800 text-slate-200 self-start rounded-bl-none'
            }\`;

            // Check if response contains the interactive buttons
            if (role === 'assistant' && text.includes('[ Emotional Support 🤝 ]')) {
                const parts = text.split('What do you need right now?');
                div.innerHTML = parts[0] + 
                    \`<p class="mt-4 text-sm text-slate-400">What do you need right now?</p>
                     <div class="flex flex-wrap gap-2 mt-3">
                        <button onclick="sendIntent('Support')" class="bg-blue-900/40 hover:bg-blue-800/60 text-blue-200 px-4 py-2 rounded-xl transition text-sm">Emotional Support 🤝</button>
                        <button onclick="sendIntent('Solutions')" class="bg-emerald-900/40 hover:bg-emerald-800/60 text-emerald-200 px-4 py-2 rounded-xl transition text-sm">Real Solutions 🧠</button>
                     </div>\`;
            } else {
                div.innerText = text;
            }

            chatBox.appendChild(div);
            chatBox.scrollTop = chatBox.scrollHeight;
        }

        function showTyping() {
            const div = document.createElement('div');
            div.id = 'typing';
            div.className = 'text-slate-500 text-sm self-start ml-2 typing-indicator italic';
            div.innerText = 'Companion is typing';
            chatBox.appendChild(div);
            chatBox.scrollTop = chatBox.scrollHeight;
        }

        function hideTyping() {
            const typing = document.getElementById('typing');
            if (typing) typing.remove();
        }

        async function sendMessage(message, intent = null) {
            appendMessage('user', message);
            input.value = '';
            showTyping();

            try {
                const res = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ sessionId, message, intent })
                });
                const data = await res.json();
                hideTyping();
                appendMessage('assistant', data.reply);
            } catch (err) {
                hideTyping();
                appendMessage('assistant', "I'm having a little trouble connecting right now. Take a deep breath, and try again in a moment.");
            }
        }

        // Handle button clicks from the AI response
        window.sendIntent = (intentType) => {
            const msg = intentType === 'Support' ? "I just need someone to listen right now." : "I need some practical advice.";
            sendMessage(msg, intentType);
        };

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const text = input.value.trim();
            if (text) sendMessage(text);
        });

        // Trigger First Experience flow on load
        window.onload = () => sendMessage("init_connection");
    </script>
</body>
</html>
`;

// Serve the frontend
app.get('/', (req, res) => {
    res.send(htmlUI);
});

// Start the server
const PORT = 3000;
app.listen(PORT, () => {
    console.log(\`\\n✨ Digital Companion is alive! \\n🌐 Open your browser and go to: http://localhost:\${PORT}\\n\`);
});
