const STATUS_COPY = {
  "en-IN": {
    idle: ["Idle", "Tap the microphone to ask a question."],
    listening: ["Listening", "Speak naturally. Tap the button to stop."],
    requesting: ["Listening", "Waiting for the browser's microphone permission."],
    processing: ["Processing", "Checking your request with the local assistant."],
    speaking: ["Speaking", "My Saathi is speaking your response."],
    error: ["Error", "Check the message below, then try again or use text."]
  },
  "hi-IN": {
    idle: ["निष्क्रिय", "सवाल पूछने के लिए माइक्रोफ़ोन दबाएँ।"],
    listening: ["सुन रहा हूँ", "आराम से बोलें। रोकने के लिए बटन दबाएँ।"],
    requesting: ["सुन रहा हूँ", "ब्राउज़र की माइक्रोफ़ोन अनुमति की प्रतीक्षा है।"],
    processing: ["जाँच जारी", "स्थानीय सहायक आपके अनुरोध को समझ रहा है।"],
    speaking: ["बोल रहा हूँ", "माय साथी आपका जवाब बोल रहा है।"],
    error: ["त्रुटि", "नीचे दिया संदेश देखें, फिर दोबारा कोशिश करें या लिखें।"]
  },
  "te-IN": {
    idle: ["సిద్ధంగా ఉంది", "ప్రశ్న అడగడానికి మైక్రోఫోన్ నొక్కండి."],
    listening: ["వింటున్నాను", "సహజంగా మాట్లాడండి. ఆపడానికి బటన్ నొక్కండి."],
    requesting: ["వింటున్నాను", "బ్రౌజర్ మైక్రోఫోన్ అనుమతి కోసం వేచి ఉంది."],
    processing: ["ప్రాసెస్ చేస్తోంది", "స్థానిక సహాయకుడు మీ అభ్యర్థనను పరిశీలిస్తున్నారు."],
    speaking: ["మాట్లాడుతోంది", "మై సాథీ మీ సమాధానాన్ని చెబుతోంది."],
    error: ["లోపం", "క్రింది సందేశాన్ని చూడండి. మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి."]
  }
};

const ERROR_COPY = {
  "en-IN": {
    unsupported: "Voice recognition isn't supported in this browser. Use Chrome or Edge, or type your request below.",
    insecure: "Microphone access requires a secure page. Open this site over HTTPS, or use the text box below.",
    permission: "Microphone permission was denied. Allow microphone access for this site in your browser settings, then try again or type your request.",
    network: "The browser speech service needs a network connection. Nothing was completed. Please try again or type your request.",
    silence: "I didn't hear speech. Check your microphone and try again, or type your request.",
    capture: "The browser couldn't access a microphone. Check that one is connected and not being used by another app, then try again or type your request.",
    service: "The browser speech service isn't available right now. Try again later or type your request.",
    timeout: "Listening took too long and was stopped. Please try again or type your request.",
    lowConfidence: "I may have misheard that. Please say it once more; I won't take any action until I'm sure.",
    start: "I couldn't start listening. Check microphone permission and try again, or type your request."
  },
  "hi-IN": {
    unsupported: "इस ब्राउज़र में आवाज़ पहचान उपलब्ध नहीं है। Chrome या Edge इस्तेमाल करें, या नीचे अपना अनुरोध लिखें।",
    insecure: "माइक्रोफ़ोन इस्तेमाल करने के लिए सुरक्षित पेज ज़रूरी है। साइट HTTPS पर खोलें या नीचे लिखें।",
    permission: "माइक्रोफ़ोन की अनुमति नहीं मिली। ब्राउज़र सेटिंग में इस साइट के लिए अनुमति दें, फिर कोशिश करें या अनुरोध लिखें।",
    network: "ब्राउज़र की वाणी सेवा के लिए इंटरनेट कनेक्शन चाहिए। कुछ भी पूरा नहीं किया गया। फिर कोशिश करें या लिखें।",
    silence: "मुझे आवाज़ सुनाई नहीं दी। माइक्रोफ़ोन जाँचें और फिर कोशिश करें, या अनुरोध लिखें।",
    capture: "ब्राउज़र माइक्रोफ़ोन इस्तेमाल नहीं कर पाया। जाँचें कि वह जुड़ा है और किसी दूसरे ऐप में इस्तेमाल नहीं हो रहा है, या अनुरोध लिखें।",
    service: "ब्राउज़र की वाणी सेवा अभी उपलब्ध नहीं है। बाद में कोशिश करें या अनुरोध लिखें।",
    timeout: "सुनने में बहुत समय लगा, इसलिए इसे रोक दिया गया। फिर कोशिश करें या अनुरोध लिखें।",
    lowConfidence: "शायद मैंने ठीक से नहीं सुना। कृपया फिर से बोलें; निश्चित हुए बिना मैं कोई कार्रवाई नहीं करूँगा।",
    start: "मैं सुनना शुरू नहीं कर पाया। माइक्रोफ़ोन की अनुमति जाँचें और फिर कोशिश करें, या अनुरोध लिखें।"
  },
  "te-IN": {
    unsupported: "ఈ బ్రౌజర్‌లో వాయిస్ గుర్తింపు అందుబాటులో లేదు. Chrome లేదా Edge వాడండి, లేదా క్రింద టైప్ చేయండి.",
    insecure: "మైక్రోఫోన్ కోసం సురక్షిత పేజీ అవసరం. ఈ సైట్‌ను HTTPSలో తెరవండి లేదా క్రింద టైప్ చేయండి.",
    permission: "మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్‌లలో ఈ సైట్‌కు అనుమతి ఇచ్చి మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి.",
    network: "బ్రౌజర్ వాయిస్ సేవకు ఇంటర్నెట్ అవసరం. ఏ చర్యా పూర్తి కాలేదు. మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి.",
    silence: "మాట వినిపించలేదు. మైక్రోఫోన్‌ను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి.",
    capture: "బ్రౌజర్ మైక్రోఫోన్‌ను ఉపయోగించలేకపోయింది. అది కనెక్ట్ అయి ఉందో, మరో యాప్ వాడటం లేదో తనిఖీ చేసి మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి.",
    service: "బ్రౌజర్ వాయిస్ సేవ ప్రస్తుతం అందుబాటులో లేదు. తర్వాత ప్రయత్నించండి లేదా టైప్ చేయండి.",
    timeout: "చాలా సేపు వినడం వల్ల ఆపివేశాం. మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి.",
    lowConfidence: "నేను తప్పుగా విని ఉండవచ్చు. దయచేసి మళ్లీ చెప్పండి; నిర్ధారించుకునే వరకు ఎలాంటి చర్య తీసుకోను.",
    start: "వినడం ప్రారంభించలేకపోయాను. మైక్రోఫోన్ అనుమతిని తనిఖీ చేసి మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి."
  }
};

export function createVoiceAssistant({ getLanguage, translate, updateAssistant, handleUtterance, notify }) {
  let recognition = null;
  let listening = false;
  let recognitionStarting = false;
  let recognitionSequence = 0;
  let recognitionTimer = null;
  let speechSequence = 0;
  let status = "idle";

  function setStatus(nextStatus, detail = "") {
    status = nextStatus;
    const localeCopy = STATUS_COPY[getLanguage()] || STATUS_COPY["en-IN"];
    const [label, defaultHint] = localeCopy[detail] || localeCopy[nextStatus] || localeCopy.idle;
    const hint = detail === "requesting" ? localeCopy.requesting[1] : defaultHint;
    const active = nextStatus === "listening";
    const statusLabel = document.querySelector("#listening-label");
    const statusHint = document.querySelector("#listening-hint");
    const talkButton = document.querySelector("#talk-button");
    const globalMic = document.querySelector("#global-mic");
    if (statusLabel) statusLabel.textContent = label;
    if (statusHint) statusHint.textContent = hint;
    [talkButton, globalMic].forEach(button => {
      if (!button) return;
      button.classList.toggle("listening", active);
      button.setAttribute("aria-pressed", String(active));
      button.setAttribute("aria-label", `${label}: ${translate("Talk to My Saathi")}`);
      button.title = `${label}: ${translate("Talk to My Saathi")}`;
    });
  }

  function errorMessage(type) {
    const messages = ERROR_COPY[getLanguage()] || ERROR_COPY["en-IN"];
    return messages[type] || messages.service;
  }

  function speak(text) {
    const spokenText = translate(text);
    if (!("speechSynthesis" in window) || typeof window.SpeechSynthesisUtterance !== "function") {
      setStatus("error");
      notify("Browser speech output is unavailable; read the response on screen.");
      return;
    }
    const synthesis = window.speechSynthesis;
    const sequence = ++speechSequence;
    try {
      synthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(spokenText);
      utterance.lang = getLanguage();
      utterance.rate = 0.9;
      const language = utterance.lang.toLowerCase();
      const languagePrefix = language.split("-")[0];
      const voices = synthesis.getVoices();
      const voice = voices.find(item => item.lang.toLowerCase() === language)
        || voices.find(item => item.lang.toLowerCase().startsWith(`${languagePrefix}-`));
      if (voice) utterance.voice = voice;
      utterance.onstart = () => {
        if (sequence === speechSequence) setStatus("speaking");
      };
      utterance.onend = () => {
        if (sequence === speechSequence && status === "speaking") setStatus("idle");
      };
      utterance.onerror = event => {
        if (sequence !== speechSequence || event.error === "canceled" || event.error === "interrupted") return;
        setStatus("error");
        notify("Browser speech output is unavailable; read the response on screen.");
      };
      synthesis.speak(utterance);
    } catch (error) {
      if (sequence === speechSequence) {
        setStatus("error");
        notify(`Browser speech output failed: ${error.message}`);
      }
    }
  }

  function cancelSpeech() {
    speechSequence += 1;
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (error) {
        console.warn("Could not stop speech synthesis cleanly:", error);
      }
    }
    if (status === "speaking") setStatus("idle");
  }

  function clearRecognitionTimer() {
    if (recognitionTimer !== null) window.clearTimeout(recognitionTimer);
    recognitionTimer = null;
  }

  function cancelRecognition() {
    const activeRecognition = recognition;
    recognition = null;
    recognitionSequence += 1;
    clearRecognitionTimer();
    recognitionStarting = false;
    listening = false;
    if (activeRecognition) {
      activeRecognition.onresult = null;
      activeRecognition.onerror = null;
      activeRecognition.onend = null;
      try {
        activeRecognition.abort();
      } catch (error) {
        console.warn("Could not stop speech recognition cleanly:", error);
      }
    }
    setStatus("idle");
  }

  function startListening() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (typeof Recognition !== "function") {
      setStatus("error");
      updateAssistant(errorMessage("unsupported"));
      return;
    }
    if (!window.isSecureContext) {
      setStatus("error");
      updateAssistant(errorMessage("insecure"));
      return;
    }
    if (listening || recognitionStarting) {
      try {
        recognition?.stop();
      } catch (error) {
        console.warn("Could not stop speech recognition cleanly:", error);
        cancelRecognition();
        setStatus("error");
        updateAssistant(errorMessage("service"));
      }
      return;
    }

    cancelSpeech();
    let activeRecognition;
    try {
      activeRecognition = new Recognition();
    } catch (error) {
      setStatus("error");
      updateAssistant(`${errorMessage("start")} (${error.message})`);
      return;
    }
    const session = ++recognitionSequence;
    recognition = activeRecognition;
    try {
      activeRecognition.lang = getLanguage();
      activeRecognition.interimResults = true;
      activeRecognition.continuous = false;
    } catch (error) {
      recognition = null;
      setStatus("error");
      updateAssistant(`${errorMessage("start")} (${error.message})`);
      return;
    }
    recognitionStarting = true;
    listening = true;
    let finalTranscript = "";
    let finalConfidence = 1;
    let recognitionError = "";
    const isCurrentSession = () => session === recognitionSequence && recognition === activeRecognition;
    setStatus("listening", "requesting");
    activeRecognition.onstart = () => {
      if (!isCurrentSession()) return;
      recognitionStarting = false;
      listening = true;
      setStatus("listening");
      updateAssistant("I'm listening. Take your time.", "", "Waiting for your words.");
    };
    activeRecognition.onresult = event => {
      if (!isCurrentSession()) return;
      let interim = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index]?.[0];
        if (!result) continue;
        if (event.results[index].isFinal) {
          finalTranscript = [finalTranscript, result.transcript].filter(Boolean).join(" ");
          const confidence = result.confidence;
          if (typeof confidence === "number") finalConfidence = Math.min(finalConfidence, confidence);
        } else {
          interim += result.transcript;
        }
      }
      updateAssistant("I'm listening. Take your time.", finalTranscript || interim, "Understanding your request…");
      if (finalTranscript.trim()) setStatus("processing");
    };
    activeRecognition.onerror = event => {
      if (!isCurrentSession()) return;
      clearRecognitionTimer();
      recognitionError = event.error || "service";
      recognitionStarting = false;
      listening = false;
      if (recognitionError === "aborted") {
        setStatus("idle");
        return;
      }
      const errorType = recognitionError === "not-allowed" || recognitionError === "service-not-allowed" ? "permission"
        : recognitionError === "network" ? "network"
          : recognitionError === "no-speech" ? "silence"
            : recognitionError === "audio-capture" ? "capture" : "service";
      setStatus("error");
      updateAssistant(errorMessage(errorType));
    };
    activeRecognition.onend = () => {
      if (!isCurrentSession()) return;
      clearRecognitionTimer();
      recognition = null;
      recognitionStarting = false;
      listening = false;
      const transcript = finalTranscript.trim();
      if (recognitionError) {
        setStatus(recognitionError === "aborted" ? "idle" : "error");
        return;
      }
      if (transcript && finalConfidence < 0.55) {
        const message = errorMessage("lowConfidence");
        setStatus("error");
        updateAssistant(message, transcript, "Speech confidence is low. Nothing has been completed.", [{ value: "repeat-request", label: "Try again" }, { value: "cancel", label: "Cancel", cancel: true }]);
        speak(message);
      } else if (transcript) {
        setStatus("processing");
        handleUtterance(transcript);
      } else {
        setStatus("error");
        updateAssistant(errorMessage("silence"));
      }
    };
    recognitionTimer = window.setTimeout(() => {
      if (!isCurrentSession()) return;
      recognition = null;
      recognitionSequence += 1;
      recognitionStarting = false;
      listening = false;
      activeRecognition.onresult = null;
      activeRecognition.onerror = null;
      activeRecognition.onend = null;
      try {
        activeRecognition.abort();
      } catch (error) {
        console.warn("Could not stop timed-out speech recognition:", error);
      }
      clearRecognitionTimer();
      setStatus("error");
      updateAssistant(errorMessage("timeout"));
    }, 120000);
    try {
      activeRecognition.start();
    } catch (error) {
      recognition = null;
      recognitionStarting = false;
      listening = false;
      clearRecognitionTimer();
      setStatus("error");
      updateAssistant(`${errorMessage("start")} (${error.message})`);
    }
  }

  function refreshStatus() {
    setStatus(status);
  }

  return {
    cancelRecognition,
    cancelSpeech,
    errorMessage,
    isActive: () => listening || recognitionStarting,
    refreshStatus,
    setStatus,
    speak,
    startListening
  };
}
