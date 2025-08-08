document.addEventListener('DOMContentLoaded', () => {
    // Check for browser support for Web Speech API
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const speechSynthesis = window.speechSynthesis;

    if (!SpeechRecognition || !speechSynthesis) {
        console.error('Speech recognition or synthesis not supported in this browser.');
        const micButton = document.getElementById('mic-button');
        if (micButton) micButton.style.display = 'none';
        return;
    }

    let voices = [];

    function populateVoiceList() {
      voices = speechSynthesis.getVoices();
    }

    populateVoiceList();
    if (speechSynthesis.onvoiceschanged !== undefined) {
        speechSynthesis.onvoiceschanged = populateVoiceList;
    }

    const recognition = new SpeechRecognition();
    const micButton = document.getElementById('mic-button');
    const messageInput = document.getElementById('message-input');
    const chatForm = document.getElementById('chat-form');

    if (!micButton || !messageInput || !chatForm) {
        console.error('Required HTML elements not found. Make sure you have a button with id="mic-button", an input with id="message-input", and a form with id="chat-form".');
        return;
    }

    // --- Speech-to-Text (Voice Input) ---
    recognition.continuous = false;
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    micButton.addEventListener('click', () => {
        if (micButton.classList.contains('is-listening')) {
            recognition.stop();
        } else {
            try {
                recognition.start();
            } catch (e) {
                console.error("Error starting recognition:", e);
                alert("Could not start voice recognition. It might already be active or an error occurred.");
            }
        }
    });

    recognition.onstart = () => {
        micButton.classList.add('is-listening');
        micButton.textContent = 'Listening...';
    };

    recognition.onresult = (event) => {
        const speechResult = event.results[0][0].transcript;
        messageInput.value = speechResult;
        // Automatically submit the form after transcription
        chatForm.dispatchEvent(new Event('submit', { cancelable: true }));
    };

    recognition.onend = () => {
        micButton.classList.remove('is-listening');
        micButton.textContent = '🎤';
    };

    recognition.onerror = (event) => {
        console.error("Speech recognition error:", event.error);

        // The 'no-speech' error is common if the user doesn't speak immediately.
        // We'll just let the UI reset in the 'onend' handler without showing an alert.
        if (event.error === 'no-speech') {
            return;
        }

        let errorMessage = "An unknown error occurred during speech recognition.";
        if (event.error === 'not-allowed') {
            errorMessage = "Microphone access was denied. Please allow microphone access in your browser settings to use this feature.";
        } else if (event.error === 'audio-capture') {
            errorMessage = "Could not capture audio. Please check that your microphone is working correctly.";
        }
        alert(errorMessage);
    };

    // --- Text-to-Speech (Voice Output) ---
    window.speak = function(text) {
        if (speechSynthesis.speaking) {
            speechSynthesis.cancel();
        }
        const utterThis = new SpeechSynthesisUtterance(text);
        const m3ganVoice = voices.find(voice => voice.name.includes('Google US English') || voice.name.includes('Zira') || voice.lang === 'en-US');
        if (m3ganVoice) {
            utterThis.voice = m3ganVoice;
        }
        speechSynthesis.speak(utterThis);
    };
});