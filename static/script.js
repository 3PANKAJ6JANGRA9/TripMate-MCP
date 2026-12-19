let currentThreadId = localStorage.getItem("travel_thread_id") || null;
let latestAnswerMarkdown = "";

const $ = (id) => document.getElementById(id);

function setPrompt(text) {
    $("userInput").value = text;
    updateCharCount();
    $("userInput").focus();
}

function updateCharCount() {
    const input = $("userInput");
    $("charCount").textContent = `${input.value.length} / ${input.maxLength}`;
}

function setLoading(isLoading) {
    $("sendBtn").disabled = isLoading;
    $("btnText").classList.toggle("hidden", isLoading);
    $("btnLoader").classList.toggle("hidden", !isLoading);
}

function showError(message) {
    $("errorBox").textContent = message;
    $("errorBox").classList.remove("hidden");
}

function hideError() {
    $("errorBox").textContent = "";
    $("errorBox").classList.add("hidden");
}

function renderMarkdown(markdown) {
    const resultBox = $("resultBox");
    if (typeof marked !== "undefined") {
        marked.setOptions({ gfm: true, breaks: true });
        const html = marked.parse(markdown || "");
        // Sanitize generated HTML before inserting it into the page.
        resultBox.innerHTML = typeof DOMPurify !== "undefined"
            ? DOMPurify.sanitize(html, { USE_PROFILES: { html: true } })
            : markdown;
    } else {
        resultBox.textContent = markdown || "";
    }
}

function showResult(answer, threadId) {
    latestAnswerMarkdown = answer || "";
    renderMarkdown(latestAnswerMarkdown);
    $("threadInfo").textContent = threadId ? `Thread ID: ${threadId}` : "Conversation";
    $("resultSection").classList.remove("hidden");
    $("resultSection").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function sendMessage() {
    hideError();
    const input = $("userInput");
    const message = input.value.trim();

    if (!message) {
        showError("Please describe the trip you want to plan.");
        input.focus();
        return;
    }

    setLoading(true);
    try {
        const response = await fetch("/api/travel", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                message: message,
                thread_id: currentThreadId
            })
        });

        let data;
        try {
            data = await response.json();
        } catch {
            throw new Error(`Server returned an invalid response (HTTP ${response.status}).`);
        }

        if (!response.ok || data.success === false) {
            throw new Error(data.error || data.detail || `Request failed (HTTP ${response.status}).`);
        }
        if (!data.answer) {
            throw new Error("The server response did not contain a travel plan.");
        }

        currentThreadId = data.thread_id || currentThreadId;
        if (currentThreadId) localStorage.setItem("travel_thread_id", currentThreadId);
        showResult(data.answer, currentThreadId);
    } catch (error) {
        showError(error.message || "Unable to connect to TripMate. Please try again.");
    } finally {
        setLoading(false);
    }
}

async function copyResult() {
    if (!latestAnswerMarkdown) return;
    try {
        await navigator.clipboard.writeText(latestAnswerMarkdown);
        const button = document.querySelector(".copy-btn");
        const previous = button.textContent;
        button.textContent = "Copied!";
        setTimeout(() => { button.textContent = previous; }, 1500);
    } catch {
        showError("Clipboard access was blocked by your browser. You can select and copy the plan manually.");
    }
}

async function downloadPDF() {
    const content = $("pdfContent");
    const button = document.querySelector(".download-btn");
    if (!latestAnswerMarkdown || !content) {
        showError("Generate a travel plan before downloading a PDF.");
        return;
    }
    if (typeof html2pdf === "undefined") {
        showError("The PDF library could not be loaded. Check your internet connection and try again.");
        return;
    }

    const previous = button.textContent;
    button.disabled = true;
    button.textContent = "Preparing PDF…";
    try {
        await html2pdf().set({
            margin: [0.45, 0.45, 0.45, 0.45],
            filename: "tripmate-travel-plan.pdf",
            image: { type: "jpeg", quality: 0.96 },
            html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff", logging: false },
            jsPDF: { unit: "in", format: "a4", orientation: "portrait" },
            pagebreak: { mode: ["css", "legacy"] }
        }).from(content).save();
    } catch (error) {
        showError("Could not create the PDF. Please try again.");
    } finally {
        button.disabled = false;
        button.textContent = previous;
    }
}

function startNewTrip() {
    currentThreadId = null;
    latestAnswerMarkdown = "";
    localStorage.removeItem("travel_thread_id");
    $("userInput").value = "";
    updateCharCount();
    $("resultBox").textContent = "";
    $("resultSection").classList.add("hidden");
    hideError();
    $("userInput").focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

document.addEventListener("DOMContentLoaded", () => {
    $("userInput").addEventListener("input", updateCharCount);
    document.querySelectorAll("[data-prompt]").forEach((button) => {
        button.addEventListener("click", () => setPrompt(button.dataset.prompt));
    });
    $("newTripBtn").addEventListener("click", startNewTrip);
    $("userInput").addEventListener("keydown", (event) => {
        if (event.ctrlKey && event.key === "Enter") {
            event.preventDefault();
            sendMessage();
        }
    });
    updateCharCount();
});
