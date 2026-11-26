
import "dotenv/config";
import express from "express";
import http from "http";
import { Server } from "socket.io";
import OpenAI from "openai";

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

const client = new OpenAI({
    baseURL: "https://api.groq.com/openai/v1",
    apiKey: process.env.GROQ_API_KEY
});

let messages = [];
let queue = Promise.resolve();

app.get("/", (req, res) => {
    res.send(`
<!DOCTYPE html>
<html>
<head>
    <title>dfgdft</title>
</head>
<body>

<h2>ksjdfhk92134@#$@sdhf</h2>

<div id="messages"></div>

<form id="form">
    <input id="text" autocomplete="off" maxlength="2000">
    <button type="submit">Send</button>
</form>

<script src="/socket.io/socket.io.js"></script>

<script>
    const a = io();
const b = document.getElementById("messages");
const c = document.getElementById("form");
const d = document.getElementById("text");
let e = sessionStorage.getItem("chatName");

if (!e) {
    e = Math.random() < 0.5 ? "Harrshet" : "ME";
    sessionStorage.setItem("chatName", e);
}
function show(x) {
    let a = document.createElement("div");
    let b = document.createElement("b");
    let c = document.createElement("span");
    b.textContent = x.sender + ": ";
    c.textContent = x.text;
    a.appendChild(b);
    a.appendChild(c);
    document.getElementById("messages").appendChild(a);
}
a.on("history", function(x) {
    b.innerHTML = "";
    x.forEach(show);
});
a.on("message", function(x) {
    show(x);
});
c.addEventListener("submit", function(x) {
    x.preventDefault();
    let y = d.value.trim();
    if (y == "") return;
    a.emit("message", {
        sender: e,
        text: y
    });
    d.value = "";
});
</script>

</body>
</html>
    `);
});

// Receive new connections
io.on("connection", (socket) => {

    socket.emit("history", messages);

    socket.on("message", (data) => {

        if (!data || typeof data.text !== "string") return;

        const text = data.text.trim().slice(0, 2000);

        if (!text) return;

        const sender =
            data.sender === "Harrshet" || data.sender === "ME"
                ? data.sender
                : "hyy";

        const message = {
            sender,
            text
        };

        messages.push(message);

        if (messages.length > 500) {
            messages.shift();
        }

        io.emit("message", message);

        // Add the message to the AI response queue
        queue = queue.then(() => respondToAI());
    });
});

// AI response
async function respondToAI() {
    try {

        const context = messages.slice(-20).map((m) => ({
            role: m.sender === "harsheet response : "
                ? "assistant"
                : "user",
            content: m.sender + ": " + m.text
        }));

        const response = await client.chat.completions.create({

            model: "openai/gpt-oss-20b",

            messages: [
                {
                    role: "system",
                    content: `You are an AI participating in a public group chat.

There are users named Harrshet and ME.
You can talk naturally with both users.
Remember the recent conversation.
Be friendly, helpful and conversational.
Keep replies reasonably concise.
You are called AI.`
                },
                ...context
            ]
        });

        const aiText =
            response.choices?.[0]?.message?.content || "";

        if (!aiText.trim()) return;

        const aiMessage = {
            sender: "harsheet response : ",
            text: aiText
        };

        messages.push(aiMessage);

        if (messages.length > 500) {
            messages.shift();
        }

        io.emit("message", aiMessage);

    } catch (error) {

        console.error("Groq API error:", error.message);

    }
}

// Start server
server.listen(PORT, "0.0.0.0", () => {
    console.log("Server running at port " + PORT);
});
