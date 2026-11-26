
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
    const socket = io();

    const messagesDiv = document.getElementById("messages");
    const form = document.getElementById("form");
    const textInput = document.getElementById("text");

    // Automatically assign a name to this browser tab
    let savedName = sessionStorage.getItem("chatName");

    if (!savedName) {
        savedName = "User " + (Math.random() < 0.5 ? "A" : "B");
        sessionStorage.setItem("chatName", savedName);
    }

    function displayMessage(data) {
        const div = document.createElement("div");

        const sender = document.createElement("b");
        sender.textContent = data.sender + ": ";

        const message = document.createElement("span");
        message.textContent = data.text;

        div.appendChild(sender);
        div.appendChild(message);

        messagesDiv.appendChild(div);
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }

    socket.on("history", (history) => {
        messagesDiv.innerHTML = "";

        history.forEach(displayMessage);
    });

    socket.on("message", (data) => {
        displayMessage(data);
    });

    form.addEventListener("submit", (event) => {
        event.preventDefault();

        const text = textInput.value.trim();

        if (!text) return;

        socket.emit("message", {
            sender: savedName,
            text: text
        });

        textInput.value = "";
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
