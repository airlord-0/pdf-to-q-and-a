/**
 * DocuQuery AI — Smart Document Knowledge Base Frontend Logic
 */

document.addEventListener("DOMContentLoaded", () => {
    // DOM Elements
    const chatViewport = document.querySelector(".chat-viewport");
    const chatBox = document.getElementById("chat-box");
    const welcomeHero = document.getElementById("welcome-hero");
    const typingIndicator = document.getElementById("typing-indicator");
    const typingStatusText = document.getElementById("typing-status-text");

    const questionForm = document.getElementById("question-form");
    const questionInput = document.getElementById("question-input");
    const sendBtn = document.getElementById("send-btn");
    const clearChatBtn = document.getElementById("clear-chat-btn");

    const uploadForm = document.getElementById("upload-form");
    const fileInput = document.getElementById("file-input");
    const dropZone = document.getElementById("drop-zone");
    const dropZoneContainer = document.getElementById("drop-zone-container");
    const attachFileBtn = document.getElementById("attach-file-btn");
    const replaceFileBtn = document.getElementById("replace-file-btn");
    const headerUploadBtn = document.getElementById("header-upload-btn");
    const windowDropOverlay = document.getElementById("window-drop-overlay");

    const activeDocCard = document.getElementById("active-doc-card");
    const activeDocIconWrap = document.getElementById("active-doc-icon-wrap");
    const activeDocName = document.getElementById("active-doc-name");
    const activeDocSize = document.getElementById("active-doc-size");
    const activeDocTime = document.getElementById("active-doc-time");
    const activeDocProgressWrap = document.getElementById("active-doc-progress-wrap");
    const progressBarFill = document.getElementById("progress-bar-fill");
    const progressPercent = document.getElementById("progress-percent");
    const progressStatusText = document.getElementById("progress-status-text");

    const docStatusBadge = document.getElementById("doc-status-badge");
    const headerDocName = document.getElementById("header-doc-name");
    const docPillDot = document.querySelector(".doc-pill-dot");

    const sidebar = document.getElementById("sidebar");
    const toggleSidebarBtn = document.getElementById("toggle-sidebar-btn");
    const closeSidebarBtn = document.getElementById("close-sidebar-btn");
    const sidebarBackdrop = document.getElementById("sidebar-backdrop");

    const docHistoryList = document.getElementById("doc-history-list");
    const clearHistoryBtn = document.getElementById("clear-history-btn");
    const suggestionChips = document.querySelectorAll(".suggestion-chip");

    // CSRF Token Helper
    function getCsrfToken() {
        const csrfInput = document.querySelector('[name=csrfmiddlewaretoken]');
        if (csrfInput) return csrfInput.value;
        const cookieValue = document.cookie
            .split('; ')
            .find(row => row.startsWith('csrftoken='))
            ?.split('=')[1];
        return cookieValue || "";
    }

    // Time formatting helper
    function getFormattedTime() {
        const now = new Date();
        let hours = now.getHours();
        const minutes = now.getMinutes().toString().padStart(2, "0");
        const ampm = hours >= 12 ? "PM" : "AM";
        hours = hours % 12;
        hours = hours ? hours : 12;
        return `${hours}:${minutes} ${ampm}`;
    }

    // Format file size
    function formatFileSize(bytes) {
        if (!bytes || bytes === 0) return "0 B";
        const k = 1024;
        const sizes = ["B", "KB", "MB", "GB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
    }

    // Document Badge and Icon Resolver
    function getFileBadgeInfo(fileName) {
        const ext = fileName.slice((fileName.lastIndexOf(".") - 1 >>> 0) + 2).toLowerCase();

        if (['pdf'].includes(ext)) {
            return { label: 'PDF', color: '#f43f5e', lightColor: '#fda4af', bg: '#fff1f2', border: '#fecdd3', emoji: '📑' };
        }
        if (['docx', 'doc'].includes(ext)) {
            return { label: 'DOCX', color: '#2563eb', lightColor: '#93c5fd', bg: '#eff6ff', border: '#bfdbfe', emoji: '📄' };
        }
        if (['pptx', 'ppt'].includes(ext)) {
            return { label: 'PPTX', color: '#ea580c', lightColor: '#fdba74', bg: '#fff7ed', border: '#fed7aa', emoji: '📊' };
        }
        if (['txt', 'md', 'markdown', 'rst', 'rtf'].includes(ext)) {
            return { label: ext === 'md' ? 'MD' : 'TXT', color: '#059669', lightColor: '#86efac', bg: '#ecfdf5', border: '#a7f3d0', emoji: '📝' };
        }
        if (['csv', 'tsv', 'json', 'xml', 'yaml', 'yml'].includes(ext)) {
            return { label: 'DATA', color: '#0891b2', lightColor: '#67e8f9', bg: '#ecfeff', border: '#a5f3fc', emoji: '📈' };
        }
        if (['epub', 'mobi', 'fb2', 'xps'].includes(ext)) {
            return { label: 'BOOK', color: '#7c3aed', lightColor: '#c4b5fd', bg: '#f5f3ff', border: '#ddd6fe', emoji: '📚' };
        }
        if (['py', 'js', 'jsx', 'ts', 'tsx', 'java', 'c', 'cpp', 'html', 'css', 'sql', 'sh'].includes(ext)) {
            return { label: 'CODE', color: '#9333ea', lightColor: '#d8b4fe', bg: '#faf5ff', border: '#e9d5ff', emoji: '💻' };
        }
        return { label: ext ? ext.toUpperCase().slice(0, 4) : 'DOC', color: '#4f46e5', lightColor: '#a5b4fc', bg: '#eef2ff', border: '#c7d2fe', emoji: '📄' };
    }

    // Lightweight markdown renderer for AI responses
    function renderMarkdown(text) {
        if (!text) return "";

        // Escape HTML
        let escaped = text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

        // Code blocks: ```language ... ```
        escaped = escaped.replace(/```(?:[a-zA-Z0-9_-]+)?\n([\s\S]*?)```/g, (match, code) => {
            return `<pre><code>${code.trim()}</code></pre>`;
        });

        // Inline code: `code`
        escaped = escaped.replace(/`([^`]+)`/g, "<code>$1</code>");

        // Bold: **text** or __text__
        escaped = escaped.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
        escaped = escaped.replace(/__([^_]+)__/g, "<strong>$1</strong>");

        // Italic: *text* or _text_
        escaped = escaped.replace(/(^|[^\*])\*([^\*]+)\*([^\*]|$)/g, "$1<em>$2</em>$3");

        // Headers
        escaped = escaped.replace(/^### (.*$)/gim, '<h4 style="margin: 8px 0 4px; font-size: 1rem;">$1</h4>');
        escaped = escaped.replace(/^## (.*$)/gim, '<h3 style="margin: 10px 0 6px; font-size: 1.1rem;">$1</h3>');
        escaped = escaped.replace(/^# (.*$)/gim, '<h2 style="margin: 12px 0 8px; font-size: 1.2rem;">$1</h2>');

        // Lists: convert bullet items
        const lines = escaped.split("\n");
        let inList = false;
        let formattedLines = [];

        for (let line of lines) {
            const bulletMatch = line.match(/^(\s*)[-*•]\s+(.+)/);
            const numMatch = line.match(/^(\s*)\d+\.\s+(.+)/);

            if (bulletMatch) {
                if (!inList) {
                    formattedLines.push("<ul>");
                    inList = "ul";
                }
                formattedLines.push(`<li>${bulletMatch[2]}</li>`);
            } else if (numMatch) {
                if (!inList) {
                    formattedLines.push("<ol>");
                    inList = "ol";
                }
                formattedLines.push(`<li>${numMatch[2]}</li>`);
            } else {
                if (inList) {
                    formattedLines.push(inList === "ul" ? "</ul>" : "</ol>");
                    inList = false;
                }
                if (line.trim().length > 0) {
                    formattedLines.push(`<p>${line}</p>`);
                }
            }
        }

        if (inList) {
            formattedLines.push(inList === "ul" ? "</ul>" : "</ol>");
        }

        return formattedLines.join("");
    }

    // Scroll chat to bottom smoothly
    function scrollToBottom() {
        if (!chatViewport) return;
        requestAnimationFrame(() => {
            chatViewport.scrollTo({
                top: chatViewport.scrollHeight,
                behavior: "smooth"
            });
        });
    }

    // Add Message Bubble to Chat
    function addMessage(text, type, options = {}) {
        // Hide welcome hero on first user interaction or dynamic message
        if (welcomeHero && welcomeHero.style.display !== "none") {
            welcomeHero.style.display = "none";
        }

        const isUser = type === "user";
        const timeString = options.time || getFormattedTime();

        // Create row
        const row = document.createElement("div");
        row.classList.add("message-row", isUser ? "user-row" : "bot-row");

        // Avatar
        const avatar = document.createElement("div");
        avatar.classList.add("avatar", isUser ? "user-avatar" : "bot-avatar");

        if (isUser) {
            avatar.innerHTML = `
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                </svg>
            `;
        } else {
            avatar.innerHTML = `
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2 2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"></path>
                    <rect x="3" y="8" width="18" height="12" rx="4"></rect>
                    <circle cx="9" cy="13" r="1.5" fill="currentColor"></circle>
                    <circle cx="15" cy="13" r="1.5" fill="currentColor"></circle>
                    <line x1="9" y1="17" x2="15" y2="17"></line>
                </svg>
            `;
        }

        // Bubble Wrapper
        const bubbleWrapper = document.createElement("div");
        bubbleWrapper.classList.add("message-bubble-wrapper");

        // Header Meta (Sender + Time)
        const metaHeader = document.createElement("div");
        metaHeader.classList.add("message-meta-header");

        const senderName = document.createElement("span");
        senderName.classList.add("sender-name");
        senderName.textContent = isUser ? "You" : "DocuQuery Assistant";

        const timeSpan = document.createElement("span");
        timeSpan.classList.add("message-time");
        timeSpan.textContent = timeString;

        metaHeader.appendChild(senderName);
        metaHeader.appendChild(timeSpan);
        bubbleWrapper.appendChild(metaHeader);

        // Bubble Content
        const bubble = document.createElement("div");
        bubble.classList.add("message", isUser ? "user-message" : "bot-message");

        if (isUser) {
            const p = document.createElement("p");
            p.textContent = text;
            bubble.appendChild(p);
        } else {
            bubble.innerHTML = renderMarkdown(text);
        }

        bubbleWrapper.appendChild(bubble);

        // Copy button for AI replies
        if (!isUser) {
            const actionsFooter = document.createElement("div");
            actionsFooter.classList.add("bubble-actions");

            const copyBtn = document.createElement("button");
            copyBtn.type = "button";
            copyBtn.classList.add("bubble-action-btn");
            copyBtn.innerHTML = `
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
                <span>Copy</span>
            `;

            copyBtn.addEventListener("click", () => {
                navigator.clipboard.writeText(text).then(() => {
                    copyBtn.innerHTML = `
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5">
                            <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                        <span style="color: #10b981;">Copied!</span>
                    `;
                    setTimeout(() => {
                        copyBtn.innerHTML = `
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                            </svg>
                            <span>Copy</span>
                        `;
                    }, 2000);
                });
            });

            actionsFooter.appendChild(copyBtn);
            bubbleWrapper.appendChild(actionsFooter);
        }

        row.appendChild(avatar);
        row.appendChild(bubbleWrapper);

        // Insert before typing indicator
        chatBox.insertBefore(row, typingIndicator);
        scrollToBottom();
    }

    // Typing Indicator Control
    function showTypingIndicator(message = "AI is thinking...") {
        if (!typingIndicator) return;
        if (typingStatusText) {
            typingStatusText.textContent = message;
        }
        typingIndicator.style.display = "flex";
        chatBox.appendChild(typingIndicator);
        scrollToBottom();
    }

    function hideTypingIndicator() {
        if (!typingIndicator) return;
        typingIndicator.style.display = "none";
    }

    // Document History Management
    const STORAGE_KEY_DOCS = "docuquery_recent_docs";

    function loadDocHistory() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY_DOCS);
            return raw ? JSON.parse(raw) : [];
        } catch (e) {
            return [];
        }
    }

    function saveDocHistory(item) {
        let history = loadDocHistory();
        history = history.filter(d => d.name !== item.name);
        history.unshift(item);
        if (history.length > 5) history.pop();
        try {
            localStorage.setItem(STORAGE_KEY_DOCS, JSON.stringify(history));
        } catch (e) {}
        renderDocHistory();
    }

    function renderDocHistory() {
        if (!docHistoryList) return;
        const history = loadDocHistory();
        if (history.length === 0) {
            docHistoryList.innerHTML = `<div class="empty-history-text">No previous documents in this session.</div>`;
            return;
        }

        docHistoryList.innerHTML = "";
        history.forEach(doc => {
            const div = document.createElement("div");
            div.classList.add("history-item");
            const icon = doc.emoji || "📄";
            div.innerHTML = `
                <div class="history-item-name" title="${doc.name}">${icon} ${doc.name}</div>
                <span style="color: #94a3b8; font-size: 0.7rem;">${doc.size || ""}</span>
            `;
            docHistoryList.appendChild(div);
        });
    }

    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener("click", () => {
            localStorage.removeItem(STORAGE_KEY_DOCS);
            renderDocHistory();
        });
    }

    renderDocHistory();

    // Drop Overlay Safety Dismissal
    let dragCounter = 0;

    function dismissDropOverlay() {
        dragCounter = 0;
        if (windowDropOverlay) {
            windowDropOverlay.classList.remove("active");
        }
    }

    // Set Active Document UI State
    function setActiveDocument(name, sizeBytes) {
        if (activeDocCard) activeDocCard.style.display = "flex";
        if (dropZoneContainer) dropZoneContainer.style.display = "none";

        const badge = getFileBadgeInfo(name);

        // Update card styling based on document type
        if (activeDocCard) {
            activeDocCard.style.backgroundColor = badge.bg;
            activeDocCard.style.borderColor = badge.border;
        }

        // Update dynamic SVG icon
        if (activeDocIconWrap) {
            activeDocIconWrap.innerHTML = `
                <svg class="pdf-svg-icon" viewBox="0 0 38 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M0 6C0 2.68629 2.68629 0 6 0H24L38 14V42C38 45.3137 35.3137 48 32 48H6C2.68629 48 0 45.3137 0 42V6Z" fill="${badge.color}"/>
                    <path d="M24 0L38 14H30C26.6863 14 24 11.3137 24 8V0Z" fill="${badge.lightColor}"/>
                    <text x="7" y="34" fill="#FFFFFF" font-size="${badge.label.length > 3 ? '9' : '10'}" font-weight="700" font-family="'Inter', sans-serif" letter-spacing="0.5">${badge.label}</text>
                </svg>
            `;
        }

        if (activeDocName) {
            activeDocName.textContent = name;
            activeDocName.title = name;
        }
        if (activeDocSize) activeDocSize.textContent = formatFileSize(sizeBytes);
        if (activeDocTime) activeDocTime.textContent = getFormattedTime();

        if (headerDocName) headerDocName.textContent = name;
        if (docPillDot) docPillDot.classList.add("active");

        if (docStatusBadge) {
            docStatusBadge.className = "status-badge status-active";
            docStatusBadge.textContent = "Indexed";
        }
    }

    function setProcessingState(percent, stageText) {
        if (activeDocProgressWrap) activeDocProgressWrap.style.display = "flex";
        if (progressBarFill) progressBarFill.style.width = `${percent}%`;
        if (progressPercent) progressPercent.textContent = `${percent}%`;
        if (progressStatusText) progressStatusText.textContent = stageText;

        if (docStatusBadge) {
            docStatusBadge.className = "status-badge status-processing";
            docStatusBadge.textContent = "Indexing...";
        }
    }

    function finishProcessingState() {
        if (progressBarFill) progressBarFill.style.width = "100%";
        if (progressPercent) progressPercent.textContent = "100%";
        if (progressStatusText) progressStatusText.textContent = "Complete";

        setTimeout(() => {
            if (activeDocProgressWrap) activeDocProgressWrap.style.display = "none";
        }, 1200);

        if (docStatusBadge) {
            docStatusBadge.className = "status-badge status-active";
            docStatusBadge.textContent = "Indexed";
        }
    }

    // Upload Execution for any supported document
    function uploadFile(file) {
        if (!file) return;

        // Dismiss drop overlay immediately whenever an upload starts
        dismissDropOverlay();

        const badge = getFileBadgeInfo(file.name);

        // Show active card and hide drop zone
        setActiveDocument(file.name, file.size);
        setProcessingState(10, `Uploading ${badge.label} document...`);
        showTypingIndicator("Processing and indexing document...");

        const formData = new FormData();
        formData.append("uploaded-file", file);

        const csrf = getCsrfToken();
        const xhr = new XMLHttpRequest();
        xhr.open("POST", uploadForm.action || "/router/uploaded/", true);
        if (csrf) {
            xhr.setRequestHeader("X-CSRFToken", csrf);
        }

        // Upload progress (0% - 40%)
        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
                const percentComplete = Math.round((event.loaded / event.total) * 40);
                setProcessingState(percentComplete, "Uploading document to server...");
            }
        };

        // Extraction and embedding timer simulation while server processes
        let progressVal = 40;
        const progressTimer = setInterval(() => {
            if (progressVal < 90) {
                progressVal += 5;
                let stage = "Extracting text content...";
                if (progressVal > 65) stage = "Generating Gemini embeddings...";
                if (progressVal > 80) stage = "Upserting vectors into Pinecone...";
                setProcessingState(progressVal, stage);
            }
        }, 400);

        xhr.onload = () => {
            clearInterval(progressTimer);
            hideTypingIndicator();
            dismissDropOverlay();

            if (xhr.status >= 200 && xhr.status < 300) {
                finishProcessingState();

                let data = {};
                try {
                    data = JSON.parse(xhr.responseText);
                } catch (e) {
                    data = { message: "Document uploaded successfully!" };
                }

                const successMessage = data.message || data["server says"] || `**${file.name}** was successfully processed and indexed into the vector store! You can now ask questions about this document.`;
                addMessage(successMessage, "bot");

                // Save to history
                saveDocHistory({
                    name: file.name,
                    size: formatFileSize(file.size),
                    time: getFormattedTime(),
                    emoji: badge.emoji
                });

                // Auto-focus question input
                if (questionInput) {
                    questionInput.focus();
                }
            } else {
                let errorMsg = `Upload error (Status ${xhr.status})`;
                try {
                    const errData = JSON.parse(xhr.responseText);
                    if (errData.error || errData.message) {
                        errorMsg = errData.error || errData.message;
                    }
                } catch (e) {}

                if (docStatusBadge) {
                    docStatusBadge.className = "status-badge status-idle";
                    docStatusBadge.textContent = "Failed";
                }
                if (activeDocProgressWrap) activeDocProgressWrap.style.display = "none";
                addMessage(`❌ ${errorMsg}`, "bot");
            }
        };

        xhr.onerror = () => {
            clearInterval(progressTimer);
            hideTypingIndicator();
            dismissDropOverlay();

            if (docStatusBadge) {
                docStatusBadge.className = "status-badge status-idle";
                docStatusBadge.textContent = "Error";
            }
            if (activeDocProgressWrap) activeDocProgressWrap.style.display = "none";
            addMessage("❌ Network connection error while uploading document. Please check server status.", "bot");
        };

        xhr.send(formData);
    }

    // Dropzone Event Listeners
    if (dropZone) {
        dropZone.addEventListener("click", () => {
            if (fileInput) fileInput.click();
        });

        dropZone.addEventListener("dragover", (e) => {
            e.preventDefault();
            dropZone.classList.add("dragover");
        });

        dropZone.addEventListener("dragleave", (e) => {
            e.preventDefault();
            dropZone.classList.remove("dragover");
        });

        dropZone.addEventListener("drop", (e) => {
            e.preventDefault();
            dropZone.classList.remove("dragover");
            dismissDropOverlay();
            const files = e.dataTransfer.files;
            if (files && files.length > 0) {
                uploadFile(files[0]);
            }
        });
    }

    // File Input change
    if (fileInput) {
        fileInput.addEventListener("change", (e) => {
            dismissDropOverlay();
            if (e.target.files && e.target.files.length > 0) {
                uploadFile(e.target.files[0]);
            }
        });
    }

    // Action buttons for file upload
    if (replaceFileBtn) {
        replaceFileBtn.addEventListener("click", () => {
            if (fileInput) fileInput.click();
        });
    }

    if (attachFileBtn) {
        attachFileBtn.addEventListener("click", () => {
            if (fileInput) fileInput.click();
        });
    }

    if (headerUploadBtn) {
        headerUploadBtn.addEventListener("click", () => {
            if (window.innerWidth <= 900) {
                openSidebar();
            }
            if (fileInput) fileInput.click();
        });
    }

    // Global Window Drag & Drop Overlay with foolproof dismissal
    if (windowDropOverlay) {
        windowDropOverlay.addEventListener("click", dismissDropOverlay);
    }

    window.addEventListener("dragenter", (e) => {
        e.preventDefault();
        dragCounter++;
        if (e.dataTransfer && Array.from(e.dataTransfer.types).includes("Files")) {
            if (windowDropOverlay) windowDropOverlay.classList.add("active");
        }
    });

    window.addEventListener("dragleave", (e) => {
        e.preventDefault();
        dragCounter--;
        // Dismiss if counter resets or if drag actually left the browser viewport
        if (dragCounter <= 0 || !e.relatedTarget || e.clientX <= 0 || e.clientY <= 0 || e.clientX >= window.innerWidth || e.clientY >= window.innerHeight) {
            dismissDropOverlay();
        }
    });

    window.addEventListener("dragover", (e) => {
        e.preventDefault();
    });

    window.addEventListener("drop", (e) => {
        e.preventDefault();
        dismissDropOverlay();

        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            uploadFile(files[0]);
        }
    });

    window.addEventListener("dragend", dismissDropOverlay);
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") dismissDropOverlay();
    });

    // Question Input auto-resize
    if (questionInput) {
        questionInput.addEventListener("input", function () {
            this.style.height = "auto";
            this.style.height = Math.min(this.scrollHeight, 160) + "px";
            if (sendBtn) {
                sendBtn.disabled = this.value.trim().length === 0;
            }
        });

        questionInput.addEventListener("keydown", function (event) {
            if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                if (this.value.trim().length > 0) {
                    questionForm.requestSubmit();
                }
            }
        });
    }

    // Question Submission
    if (questionForm) {
        questionForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            const question = questionInput.value.trim();
            if (!question) return;

            // Append user message
            addMessage(question, "user");

            // Reset input field height
            questionInput.value = "";
            questionInput.style.height = "auto";
            if (sendBtn) sendBtn.disabled = true;

            // Show typing indicator
            showTypingIndicator("Searching Pinecone and generating answer...");

            try {
                const formData = new FormData(questionForm);
                formData.set("question", question);

                const response = await fetch(questionForm.action || "/router/questions/", {
                    method: "POST",
                    headers: {
                        "X-CSRFToken": getCsrfToken()
                    },
                    body: formData
                });

                hideTypingIndicator();

                if (!response.ok) {
                    throw new Error(`Server returned HTTP ${response.status}`);
                }

                const data = await response.json();
                const answer = data.answer || "No response received from model.";
                addMessage(answer, "bot");

            } catch (error) {
                console.error("Question error:", error);
                hideTypingIndicator();
                addMessage("⚠️ Sorry, an error occurred while generating the answer. Please check backend connection or verify that a document was indexed.", "bot");
            }
        });
    }

    // Sidebar Toggle (Mobile & Responsive)
    function openSidebar() {
        if (sidebar) sidebar.classList.add("open");
        if (sidebarBackdrop) sidebarBackdrop.classList.add("active");
    }

    function closeSidebar() {
        if (sidebar) sidebar.classList.remove("open");
        if (sidebarBackdrop) sidebarBackdrop.classList.remove("active");
    }

    if (toggleSidebarBtn) {
        toggleSidebarBtn.addEventListener("click", () => {
            if (sidebar.classList.contains("open")) {
                closeSidebar();
            } else {
                openSidebar();
            }
        });
    }

    if (closeSidebarBtn) {
        closeSidebarBtn.addEventListener("click", closeSidebar);
    }

    if (sidebarBackdrop) {
        sidebarBackdrop.addEventListener("click", closeSidebar);
    }

    // Clear Chat Button
    if (clearChatBtn) {
        clearChatBtn.addEventListener("click", () => {
            const messages = chatBox.querySelectorAll(".message-row:not(#typing-indicator)");
            messages.forEach((msg, idx) => {
                // Keep the first bot welcome message or restore welcome hero
                if (idx > 0) {
                    msg.remove();
                }
            });
            if (welcomeHero) {
                welcomeHero.style.display = "flex";
            }
            scrollToBottom();
        });
    }

    // Suggestion Chips Click
    suggestionChips.forEach(chip => {
        chip.addEventListener("click", () => {
            const prompt = chip.getAttribute("data-prompt");
            if (prompt && questionInput) {
                questionInput.value = prompt;
                questionInput.style.height = "auto";
                questionInput.style.height = Math.min(questionInput.scrollHeight, 160) + "px";
                if (sendBtn) sendBtn.disabled = false;
                questionInput.focus();

                if (window.innerWidth <= 900) {
                    closeSidebar();
                }
            }
        });
    });
});
