document.addEventListener('DOMContentLoaded', () => {
    // Chat elements
    const chatForm = document.getElementById('chat-form');
    const messageInput = document.getElementById('message-input');
    const chatOutput = document.getElementById('chat-output');
    const sendButton = chatForm.querySelector('button');
    const chatApiUrl = 'http://127.0.0.1:5000/api/message';

    // Code generator elements
    const generateBtn = document.getElementById('generate-btn');
    const promptInput = document.getElementById('prompt-input');
    const codeOutput = document.getElementById('code-output').querySelector('code');
    const codeGenApiUrl = 'http://127.0.0.1:5000/generate-code';

    // --- Chat Logic ---
    chatForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const message = messageInput.value.trim();

        if (message === '') {
            return;
        }

        appendMessage('You', message);
        messageInput.value = '';

        if (message.startsWith('/generate')) {
            const prompt = message.substring('/generate'.length).trim();
            promptInput.value = prompt;
            generateBtn.click();
        } else {
            // Disable form during submission
            messageInput.disabled = true;
            sendButton.disabled = true;

            const botTypingMessage = appendMessage('Bot', 'Thinking...');
            botTypingMessage.classList.add('typing');

            try {
                const response = await fetch(chatApiUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ message })
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({ error: 'Failed to parse error response.' }));
                    botTypingMessage.innerHTML = `<strong>Bot:</strong> <span class="error">Error: ${escapeHTML(errorData.error || response.statusText)}</span>`;
                    return;
                }

                const data = await response.json();
                botTypingMessage.innerHTML = `<strong>Bot:</strong> ${escapeHTML(data.reply)}`;

                // Speak the response
                if (window.speak) {
                    window.speak(data.reply);
                }
            } catch (error) {
                // This catches network errors, like the server being down, or CORS issues.
                botTypingMessage.innerHTML = `<strong>Bot:</strong> <span class="error">Error: ${escapeHTML(error.message)}. Could not connect to the backend.</span>`;
            } finally {
                botTypingMessage.classList.remove('typing');
                // Re-enable form
                messageInput.disabled = false;
                sendButton.disabled = false;
                messageInput.focus();
            }
        }
    });

    function appendMessage(sender, text) {
        const messageElement = document.createElement('div');
        messageElement.classList.add('message', sender.toLowerCase() === 'you' ? 'user-message' : 'bot-message');
        const senderElement = document.createElement('strong');
        senderElement.textContent = `${sender}: `;
        messageElement.appendChild(senderElement);
        messageElement.appendChild(document.createTextNode(text)); // Use createTextNode for safety
        chatOutput.appendChild(messageElement);
        chatOutput.scrollTop = chatOutput.scrollHeight;
        return messageElement;
    }

    function appendCodeMessage(sender, code) {
        const messageElement = document.createElement('div');
        messageElement.classList.add('message', 'bot-message', 'code-message');
        messageElement.innerHTML = `<strong>${sender}:</strong>`;
        const pre = document.createElement('pre');
        const codeElement = document.createElement('code');
        codeElement.textContent = code;
        pre.appendChild(codeElement);
        messageElement.appendChild(pre);
        chatOutput.appendChild(messageElement);
        chatOutput.scrollTop = chatOutput.scrollHeight;
        return messageElement;
    }

    // --- Code Generator Logic ---
    generateBtn.addEventListener('click', async () => {
        const prompt = promptInput.value.trim();

        if (prompt === '') {
            return;
        }

        generateBtn.disabled = true;
        const waitingMessage = 'Generating code...';
        codeOutput.textContent = waitingMessage;
        const botTypingMessage = appendMessage('Bot', waitingMessage);
        botTypingMessage.classList.add('typing');

        try {
            const response = await fetch(codeGenApiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ prompt })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: 'Failed to parse error response.' }));
                const errorMessage = `Error: ${escapeHTML(errorData.error || response.statusText)}`;
                codeOutput.innerHTML = `<span class="error">${errorMessage}</span>`;
                botTypingMessage.innerHTML = `<strong>Bot:</strong> <span class="error">${errorMessage}</span>`;
                return;
            }

            const data = await response.json();
            codeOutput.textContent = data.code;
            chatOutput.removeChild(botTypingMessage); // Remove "Generating code..." message
            appendCodeMessage('Bot', data.code); // Append formatted code
        } catch (error) {
            const errorMessage = `Error: ${escapeHTML(error.message)}. Could not connect to the backend.`;
            codeOutput.innerHTML = `<span class="error">${errorMessage}</span>`;
            botTypingMessage.innerHTML = `<strong>Bot:</strong> <span class="error">${errorMessage}</span>`;
        } finally {
            generateBtn.disabled = false;
            botTypingMessage.classList.remove('typing');
        }
    });

    function escapeHTML(str) {
        const p = document.createElement('p');
        p.textContent = str;
        return p.innerHTML;
    }
});