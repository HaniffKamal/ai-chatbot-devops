/**
 * ==============================================================================
 * Haniff Kamal Portfolio Assistant — Client Script
 * Handles live /health telemetry, accessible messaging, XSS-safe Markdown,
 * request cancellation/retry, non-blocking undo reset, and theme preference.
 * ==============================================================================
 */

(function () {
    "use strict";

    const STORAGE_KEYS = {
        theme: "haniff-chatbot-theme",
        history: "haniff-chatbot-history-v1"
    };
    const MAX_MESSAGE_LENGTH = 1000;
    const COUNTER_REVEAL_THRESHOLD = 750;
    const COUNTER_WARN_THRESHOLD = 950;
    const UNDO_TIMEOUT_MS = 8000;

    const elements = {
        statusPill: document.getElementById("service-status"),
        statusIcon: document.getElementById("service-status-icon"),
        statusText: document.getElementById("service-status-text"),
        themeToggleBtn: document.getElementById("theme-toggle-btn"),
        clearBtn: document.getElementById("clear-chat-btn"),
        undoBanner: document.getElementById("undo-banner"),
        undoClearBtn: document.getElementById("undo-clear-btn"),
        dismissUndoBtn: document.getElementById("dismiss-undo-btn"),
        chatViewport: document.getElementById("chat-viewport"),
        welcomePanel: document.getElementById("welcome-panel"),
        messagesContainer: document.getElementById("chat-messages"),
        typingRow: document.getElementById("chat-typing-row"),
        scrollBottomBtn: document.getElementById("scroll-bottom-btn"),
        topicsDrawer: document.getElementById("topics-drawer"),
        topicsToggleBtn: document.getElementById("topics-toggle-btn"),
        topicsCloseBtn: document.getElementById("topics-close-btn"),
        form: document.getElementById("chat-form"),
        input: document.getElementById("chat-input"),
        charCounter: document.getElementById("char-counter"),
        composerError: document.getElementById("composer-error"),
        sendBtn: document.getElementById("chat-send-btn"),
        stopBtn: document.getElementById("chat-stop-btn"),
        srStatus: document.getElementById("sr-status"),
        starterButtons: document.querySelectorAll(".starter-card, .topic-chip")
    };

    let isGenerating = false;
    let activeAbortController = null;
    let abortedByClear = false;
    let undoTimerId = null;
    let clearedBackup = null;
    let conversationHistory = [];

    const colorSchemeQuery = window.matchMedia
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;
    const reducedMotionQuery = window.matchMedia
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    // --------------------------------------------------------------------------
    // Safe Storage & Accessibility Helpers
    // --------------------------------------------------------------------------

    function readStorage(storage, key) {
        try {
            return storage.getItem(key);
        } catch {
            return null;
        }
    }

    function writeStorage(storage, key, value) {
        try {
            if (value === null) {
                storage.removeItem(key);
            } else {
                storage.setItem(key, value);
            }
        } catch {
            // Storage may be blocked in strict third-party iframe contexts.
        }
    }

    function announce(message) {
        if (!elements.srStatus || !message) return;
        elements.srStatus.textContent = "";
        window.requestAnimationFrame(function () {
            elements.srStatus.textContent = message;
        });
    }

    function escapeHTML(str) {
        const div = document.createElement("div");
        div.textContent = str;
        return div.innerHTML;
    }

    function formatTime(isoString) {
        try {
            const date = isoString ? new Date(isoString) : new Date();
            return new Intl.DateTimeFormat(undefined, {
                hour: "2-digit",
                minute: "2-digit"
            }).format(date);
        } catch {
            return "";
        }
    }

    function createSvgIcon(paths, width, height) {
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("width", String(width));
        svg.setAttribute("height", String(height));
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("stroke-width", "1.9");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
        svg.setAttribute("aria-hidden", "true");
        svg.innerHTML = paths;
        return svg;
    }

    function copyTextToClipboard(text) {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            return navigator.clipboard.writeText(text);
        }
        return new Promise(function (resolve, reject) {
            const helper = document.createElement("textarea");
            helper.value = text;
            helper.setAttribute("readonly", "");
            helper.style.position = "fixed";
            helper.style.opacity = "0";
            document.body.appendChild(helper);
            helper.select();
            try {
                const ok = document.execCommand("copy");
                document.body.removeChild(helper);
                if (ok) resolve();
                else reject(new Error("Copy command failed"));
            } catch (err) {
                document.body.removeChild(helper);
                reject(err);
            }
        });
    }

    // --------------------------------------------------------------------------
    // Adaptive Light / Dark Theme Management
    // --------------------------------------------------------------------------

    function getEffectiveTheme() {
        const explicit = document.documentElement.getAttribute("data-theme");
        if (explicit === "light" || explicit === "dark") {
            return explicit;
        }
        return colorSchemeQuery && colorSchemeQuery.matches ? "dark" : "light";
    }

    function syncThemeButton() {
        const effective = getEffectiveTheme();
        const nextLabel = effective === "dark"
            ? "Switch to light theme"
            : "Switch to dark theme";
        elements.themeToggleBtn.setAttribute("aria-label", nextLabel);
        elements.themeToggleBtn.setAttribute("title", nextLabel);
    }

    function initTheme() {
        const saved = readStorage(window.localStorage, STORAGE_KEYS.theme);
        if (saved === "light" || saved === "dark") {
            document.documentElement.setAttribute("data-theme", saved);
        }
        syncThemeButton();

        if (colorSchemeQuery && typeof colorSchemeQuery.addEventListener === "function") {
            colorSchemeQuery.addEventListener("change", function () {
                if (!readStorage(window.localStorage, STORAGE_KEYS.theme)) {
                    syncThemeButton();
                }
            });
        }
    }

    function toggleTheme() {
        const current = getEffectiveTheme();
        const next = current === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        writeStorage(window.localStorage, STORAGE_KEYS.theme, next);
        syncThemeButton();
        announce(`Switched to ${next} theme`);
    }

    // --------------------------------------------------------------------------
    // Live Backend Health Telemetry (/health)
    // --------------------------------------------------------------------------

    const STATUS_ICON_PATHS = {
        checking: '<circle cx="12" cy="12" r="9"></circle><polyline points="12 7 12 12 15 14"></polyline>',
        ready: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>',
        degraded: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>',
        offline: '<circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line>'
    };

    function setHealthPill(state, label, detailTitle) {
        elements.statusPill.setAttribute("data-state", state);
        elements.statusText.textContent = label;
        if (elements.statusIcon && STATUS_ICON_PATHS[state]) {
            elements.statusIcon.innerHTML = STATUS_ICON_PATHS[state];
        }
        if (detailTitle) {
            elements.statusPill.setAttribute("title", detailTitle);
        } else {
            elements.statusPill.removeAttribute("title");
        }
    }

    async function checkBackendHealth() {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(function () {
            controller.abort();
        }, 5000);

        try {
            const response = await fetch("/health", {
                method: "GET",
                headers: { Accept: "application/json" },
                signal: controller.signal
            });

            if (!response.ok) {
                setHealthPill("offline", "Offline", `Health endpoint returned HTTP ${response.status}`);
                return;
            }

            const data = await response.json();
            const hasProvider = Boolean(data.ollama_connected || data.groq_connected);

            if (data.status === "ok" && hasProvider) {
                setHealthPill(
                    "ready",
                    "Online",
                    "Portfolio knowledge base and inference provider are ready"
                );
            } else if (data.status === "ok") {
                setHealthPill(
                    "degraded",
                    "Limited",
                    "Knowledge base is ready; primary provider probe is inactive"
                );
            } else {
                setHealthPill(
                    "degraded",
                    "Degraded",
                    "Knowledge base index is warming up or unavailable"
                );
            }
        } catch {
            setHealthPill("offline", "Offline", "Unable to reach assistant backend");
        } finally {
            window.clearTimeout(timeoutId);
        }
    }

    // --------------------------------------------------------------------------
    // Safe Markdown Parsing & Post-Sanitization Enhancement
    // --------------------------------------------------------------------------

    function renderSafeMarkdown(text) {
        if (!text) return "";

        if (typeof marked !== "undefined" && typeof marked.parse === "function") {
            try {
                const rawHtml = marked.parse(text, {
                    gfm: true,
                    breaks: true
                });

                if (typeof DOMPurify !== "undefined" && typeof DOMPurify.sanitize === "function") {
                    return DOMPurify.sanitize(rawHtml, {
                        USE_PROFILES: { html: true }
                    });
                }
                return rawHtml;
            } catch (err) {
                console.warn("marked.js parse error, using safe fallback:", err);
            }
        }

        let safe = escapeHTML(text);
        safe = safe.replace(/`([^`]+)`/g, "<code>$1</code>");
        safe = safe.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
        safe = safe.replace(/__([^_]+)__/g, "<strong>$1</strong>");
        safe = safe.replace(/\*([^*]+)\*/g, "<em>$1</em>");
        safe = safe.replace(/_([^_]+)_/g, "<em>$1</em>");
        safe = safe.replace(/\n\n+/g, "</p><p>");
        safe = safe.replace(/\n/g, "<br>");
        return `<p>${safe}</p>`;
    }

    function enhanceMessageDom(container) {
        // Harden external links so they never navigate away from an iframe host.
        container.querySelectorAll("a[href]").forEach(function (link) {
            const href = link.getAttribute("href") || "";
            try {
                const resolved = new URL(href, window.location.origin);
                if (!["http:", "https:", "mailto:"].includes(resolved.protocol)) {
                    link.replaceWith(document.createTextNode(link.textContent || ""));
                    return;
                }
                if (resolved.protocol !== "mailto:") {
                    link.setAttribute("target", "_blank");
                    link.setAttribute("rel", "noopener noreferrer");
                }
            } catch {
                link.replaceWith(document.createTextNode(link.textContent || ""));
            }
        });

        // Wrap wide tables individually so mobile reading stays intact.
        container.querySelectorAll("table").forEach(function (table) {
            if (table.parentElement && table.parentElement.classList.contains("table-scroll")) {
                return;
            }
            const wrapper = document.createElement("div");
            wrapper.className = "table-scroll";
            wrapper.setAttribute("tabindex", "0");
            wrapper.setAttribute("role", "region");
            wrapper.setAttribute("aria-label", "Scrollable data table");
            table.parentNode.insertBefore(wrapper, table);
            wrapper.appendChild(table);
        });

        // Upgrade fenced <pre> code blocks with language label + Copy button.
        container.querySelectorAll("pre").forEach(function (pre) {
            if (pre.parentElement && pre.parentElement.classList.contains("code-block")) {
                return;
            }
            const codeEl = pre.querySelector("code");
            const langMatch = codeEl
                ? Array.from(codeEl.classList).find(function (cls) {
                    return cls.startsWith("language-");
                })
                : null;
            const langLabel = langMatch ? langMatch.replace("language-", "") : "code";

            const block = document.createElement("div");
            block.className = "code-block";

            const header = document.createElement("div");
            header.className = "code-block-header";

            const langSpan = document.createElement("span");
            langSpan.className = "code-block-lang";
            langSpan.textContent = langLabel;

            const copyBtn = document.createElement("button");
            copyBtn.type = "button";
            copyBtn.className = "code-copy-btn";
            copyBtn.setAttribute("aria-label", `Copy ${langLabel} code`);
            copyBtn.textContent = "Copy";

            copyBtn.addEventListener("click", function () {
                const rawCode = codeEl ? codeEl.textContent || "" : pre.textContent || "";
                copyTextToClipboard(rawCode).then(function () {
                    copyBtn.textContent = "Copied";
                    announce("Code snippet copied to clipboard");
                    window.setTimeout(function () {
                        copyBtn.textContent = "Copy";
                    }, 2000);
                }).catch(function () {
                    announce("Failed to copy code snippet");
                });
            });

            header.appendChild(langSpan);
            header.appendChild(copyBtn);
            pre.parentNode.insertBefore(block, pre);
            block.appendChild(header);
            block.appendChild(pre);
        });
    }

    // --------------------------------------------------------------------------
    // Scroll & Layout Sync
    // --------------------------------------------------------------------------

    function scrollToBottom(instant) {
        const behavior = instant || (reducedMotionQuery && reducedMotionQuery.matches)
            ? "auto"
            : "smooth";
        elements.chatViewport.scrollTo({
            top: elements.chatViewport.scrollHeight,
            behavior: behavior
        });
    }

    function updateScrollBottomButton() {
        const vp = elements.chatViewport;
        const distanceFromBottom = vp.scrollHeight - vp.scrollTop - vp.clientHeight;
        const hasMessages = conversationHistory.length > 0;
        elements.scrollBottomBtn.hidden = !(hasMessages && distanceFromBottom > 140);
    }

    function syncWelcomeVisibility() {
        const hasMessages = conversationHistory.length > 0;
        elements.welcomePanel.hidden = hasMessages;
        elements.clearBtn.disabled = !hasMessages;
    }

    function persistHistory() {
        writeStorage(
            window.sessionStorage,
            STORAGE_KEYS.history,
            JSON.stringify(conversationHistory)
        );
    }

    // --------------------------------------------------------------------------
    // Message Rendering
    // --------------------------------------------------------------------------

    function buildCopyButton(rawText) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "msg-action-btn";
        btn.setAttribute("aria-label", "Copy response");

        const copyIconSvg =
            '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>' +
            '<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>';
        const checkIconSvg = '<polyline points="20 6 9 17 4 12"></polyline>';

        const labelSpan = document.createElement("span");
        labelSpan.textContent = "Copy";

        btn.appendChild(createSvgIcon(copyIconSvg, 14, 14));
        btn.appendChild(labelSpan);

        let resetTimer = null;
        btn.addEventListener("click", function () {
            copyTextToClipboard(rawText).then(function () {
                btn.setAttribute("data-copied", "true");
                btn.replaceChildren(createSvgIcon(checkIconSvg, 14, 14), labelSpan);
                labelSpan.textContent = "Copied";
                announce("Response copied to clipboard");

                if (resetTimer) window.clearTimeout(resetTimer);
                resetTimer = window.setTimeout(function () {
                    btn.removeAttribute("data-copied");
                    labelSpan.textContent = "Copy";
                    btn.replaceChildren(createSvgIcon(copyIconSvg, 14, 14), labelSpan);
                }, 2000);
            }).catch(function () {
                announce("Unable to copy response");
            });
        });

        return btn;
    }

    function buildRetryButton(promptToRetry, labelText) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "msg-action-btn";
        const refreshPaths =
            '<polyline points="23 4 23 10 17 10"></polyline>' +
            '<path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>';
        const span = document.createElement("span");
        span.textContent = labelText || "Retry";
        btn.appendChild(createSvgIcon(refreshPaths, 14, 14));
        btn.appendChild(span);

        btn.addEventListener("click", function () {
            if (!isGenerating) {
                handleSendMessage(promptToRetry);
            }
        });
        return btn;
    }

    function appendMessage(entry, skipPersist) {
        const role = entry.role;
        const content = entry.content;
        const status = entry.status || "success";
        const timestamp = entry.timestamp || new Date().toISOString();

        const row = document.createElement("article");
        row.className = `chat-message chat-message-${role}`;
        if (role === "assistant" && status === "degraded") {
            row.classList.add("chat-message-degraded");
        }

        if (role !== "user") {
            const avatar = document.createElement("div");
            avatar.className = "assistant-avatar";
            avatar.setAttribute("aria-hidden", "true");

            if (role === "error") {
                avatar.appendChild(
                    createSvgIcon(
                        '<circle cx="12" cy="12" r="10"></circle>' +
                        '<line x1="12" y1="8" x2="12" y2="12"></line>' +
                        '<line x1="12" y1="16" x2="12.01" y2="16"></line>',
                        16,
                        16
                    )
                );
            } else if (status === "degraded") {
                avatar.appendChild(
                    createSvgIcon(
                        '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>' +
                        '<line x1="12" y1="9" x2="12" y2="13"></line>' +
                        '<line x1="12" y1="17" x2="12.01" y2="17"></line>',
                        16,
                        16
                    )
                );
            } else {
                avatar.appendChild(
                    createSvgIcon(
                        '<line x1="5" y1="15" x2="5" y2="9"></line>' +
                        '<line x1="9.5" y1="19" x2="9.5" y2="5"></line>' +
                        '<line x1="14.5" y1="17" x2="14.5" y2="7"></line>' +
                        '<line x1="19" y1="14" x2="19" y2="10"></line>',
                        16,
                        16
                    )
                );
            }
            row.appendChild(avatar);
        }

        const bodyCol = document.createElement("div");
        bodyCol.className = "message-body-col";

        const bubble = document.createElement("div");
        bubble.className = "chat-bubble";

        if (role === "user") {
            const p = document.createElement("p");
            p.textContent = content;
            bubble.appendChild(p);
        } else if (role === "error") {
            bubble.setAttribute("role", "alert");
            const heading = document.createElement("div");
            heading.className = "error-header";
            heading.textContent = entry.errorTitle || "Unable to get a response";
            const detail = document.createElement("p");
            detail.textContent = content;
            bubble.appendChild(heading);
            bubble.appendChild(detail);
        } else {
            bubble.innerHTML = renderSafeMarkdown(content);
            enhanceMessageDom(bubble);
        }

        bodyCol.appendChild(bubble);

        if (role === "assistant" || (role === "error" && entry.failedPrompt)) {
            const actionsRow = document.createElement("div");
            actionsRow.className = "message-actions";

            if (role === "assistant") {
                actionsRow.appendChild(buildCopyButton(content));
            }

            if (entry.failedPrompt && (role === "error" || status === "degraded")) {
                actionsRow.appendChild(
                    buildRetryButton(entry.failedPrompt, role === "error" ? "Retry" : "Try again")
                );
            }

            if (role === "assistant" && status === "degraded") {
                const warnBadge = document.createElement("span");
                warnBadge.className = "message-meta-badge message-meta-badge-warn";
                warnBadge.textContent = "Limited availability fallback";
                actionsRow.appendChild(warnBadge);
            } else if (role === "assistant" && entry.contextUsed) {
                const ragBadge = document.createElement("span");
                ragBadge.className = "message-meta-badge";
                ragBadge.textContent = "Grounded in portfolio docs";
                actionsRow.appendChild(ragBadge);
            }

            const timeLabel = formatTime(timestamp);
            if (timeLabel) {
                const timeSpan = document.createElement("span");
                timeSpan.className = "message-meta-badge";
                timeSpan.textContent = timeLabel;
                actionsRow.appendChild(timeSpan);
            }

            bodyCol.appendChild(actionsRow);
        }

        row.appendChild(bodyCol);
        elements.messagesContainer.appendChild(row);

        if (!skipPersist) {
            conversationHistory.push({
                role: role,
                content: content,
                status: status,
                contextUsed: Boolean(entry.contextUsed),
                errorTitle: entry.errorTitle || null,
                failedPrompt: entry.failedPrompt || null,
                timestamp: timestamp
            });
            persistHistory();
        }

        syncWelcomeVisibility();
        scrollToBottom(skipPersist);
    }

    // --------------------------------------------------------------------------
    // Composer & Drawer Controls
    // --------------------------------------------------------------------------

    function updateComposerUI() {
        const value = elements.input.value;
        const length = value.length;
        const hasText = value.trim().length > 0;

        elements.sendBtn.disabled = isGenerating || !hasText;

        if (length >= COUNTER_REVEAL_THRESHOLD) {
            elements.charCounter.hidden = false;
            elements.charCounter.textContent = `${length} / ${MAX_MESSAGE_LENGTH}`;
            elements.charCounter.setAttribute(
                "data-near-limit",
                length >= COUNTER_WARN_THRESHOLD ? "true" : "false"
            );
        } else {
            elements.charCounter.hidden = true;
            elements.charCounter.removeAttribute("data-near-limit");
        }

        if (hasText && !elements.composerError.hidden) {
            clearInlineError();
        }
    }

    function autoResizeTextarea() {
        elements.input.style.height = "auto";
        const nextHeight = Math.min(elements.input.scrollHeight, 160);
        elements.input.style.height = `${Math.max(nextHeight, 24)}px`;
    }

    function showInlineError(message) {
        elements.composerError.textContent = message;
        elements.composerError.hidden = false;
    }

    function clearInlineError() {
        elements.composerError.textContent = "";
        elements.composerError.hidden = true;
    }

    function isFinePointer() {
        return Boolean(
            window.matchMedia && window.matchMedia("(pointer: fine)").matches
        );
    }

    function setTopicsDrawerOpen(open) {
        elements.topicsDrawer.hidden = !open;
        elements.topicsToggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
        if (open) {
            const firstChip = elements.topicsDrawer.querySelector(".topic-chip");
            if (firstChip) {
                firstChip.focus();
            }
        }
    }

    function setLoading(loading) {
        const focusWasInForm = elements.form.contains(document.activeElement);
        isGenerating = loading;
        elements.input.disabled = loading;
        elements.sendBtn.hidden = loading;
        elements.stopBtn.hidden = !loading;
        elements.typingRow.hidden = !loading;
        updateComposerUI();

        if (loading) {
            announce("Searching portfolio documents and generating reply");
            if (focusWasInForm) {
                elements.stopBtn.focus({ preventScroll: true });
            }
            scrollToBottom(false);
        } else if (isFinePointer()) {
            elements.input.focus();
        }
    }

    // --------------------------------------------------------------------------
    // Error Formatting (Rate Limits, Validation, Network Outages)
    // --------------------------------------------------------------------------

    async function describeHttpError(response) {
        if (response.status === 429) {
            return {
                title: "Rate limit reached",
                message: "Too many messages were sent in a short window. Please wait a few seconds and try again."
            };
        }

        if (response.status === 502 || response.status === 503 || response.status === 504) {
            return {
                title: "Assistant temporarily unavailable",
                message: "The backend service is starting up or temporarily unreachable. Please try again in a moment."
            };
        }

        const payload = await response.json().catch(function () {
            return null;
        });

        if (response.status === 422 && payload && payload.detail) {
            const detailText = Array.isArray(payload.detail)
                ? payload.detail.map(function (item) {
                    return item.msg || "Invalid input";
                }).join("; ")
                : String(payload.detail);
            return {
                title: "Message could not be validated",
                message: `${detailText}. Keep questions between 1 and ${MAX_MESSAGE_LENGTH} characters.`
            };
        }

        return {
            title: `Request error (${response.status})`,
            message: (payload && typeof payload.detail === "string" && payload.detail)
                ? payload.detail
                : "Something went wrong while processing your question. Please try again."
        };
    }

    // --------------------------------------------------------------------------
    // Chat Submission & Cancellation
    // --------------------------------------------------------------------------

    async function handleSendMessage(rawPrompt) {
        const trimmed = rawPrompt.trim();
        if (isGenerating) return;

        if (!trimmed) {
            showInlineError("Enter a question or pick one of the suggested topics above.");
            elements.input.focus();
            return;
        }

        clearInlineError();
        setTopicsDrawerOpen(false);
        dismissUndoBanner();

        elements.input.value = "";
        autoResizeTextarea();

        appendMessage({
            role: "user",
            content: trimmed
        });

        activeAbortController = new AbortController();
        abortedByClear = false;
        setLoading(true);

        try {
            const response = await fetch("/api/chat", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json"
                },
                body: JSON.stringify({ message: trimmed }),
                signal: activeAbortController.signal
            });

            if (!response.ok) {
                const errInfo = await describeHttpError(response);
                appendMessage({
                    role: "error",
                    errorTitle: errInfo.title,
                    content: errInfo.message,
                    failedPrompt: trimmed
                });
                if (response.status >= 500) {
                    checkBackendHealth();
                }
                return;
            }

            const data = await response.json();
            const replyText = data.reply || "No response received from the assistant.";
            const replyStatus = data.status === "degraded" ? "degraded" : "success";

            appendMessage({
                role: "assistant",
                content: replyText,
                status: replyStatus,
                contextUsed: Boolean(data.context_used),
                failedPrompt: replyStatus === "degraded" ? trimmed : null
            });

            announce(
                replyStatus === "degraded"
                    ? "Fallback response received"
                    : "Assistant response received"
            );
            checkBackendHealth();
        } catch (err) {
            if (err && err.name === "AbortError") {
                if (!abortedByClear) {
                    if (!elements.input.value.trim()) {
                        elements.input.value = trimmed;
                        autoResizeTextarea();
                    }
                    announce("Response generation stopped");
                }
                return;
            }

            const offlineMessage = navigator.onLine === false
                ? "You appear to be offline. Check your internet connection and retry."
                : "Could not reach the assistant service. Please try again in a moment.";

            appendMessage({
                role: "error",
                errorTitle: "Connection problem",
                content: offlineMessage,
                failedPrompt: trimmed
            });
            checkBackendHealth();
        } finally {
            activeAbortController = null;
            setLoading(false);
        }
    }

    // --------------------------------------------------------------------------
    // Non-Blocking Clear & Undo
    // --------------------------------------------------------------------------

    function dismissUndoBanner() {
        if (undoTimerId) {
            window.clearTimeout(undoTimerId);
            undoTimerId = null;
        }
        clearedBackup = null;
        elements.undoBanner.hidden = true;
    }

    function clearConversation() {
        if (activeAbortController) {
            abortedByClear = true;
            activeAbortController.abort();
        }
        if (conversationHistory.length === 0) return;

        clearedBackup = conversationHistory.slice();
        conversationHistory = [];
        elements.messagesContainer.innerHTML = "";
        writeStorage(window.sessionStorage, STORAGE_KEYS.history, null);
        syncWelcomeVisibility();
        updateScrollBottomButton();

        elements.undoBanner.hidden = false;
        announce("Conversation cleared. Use Undo to restore.");

        if (undoTimerId) window.clearTimeout(undoTimerId);
        undoTimerId = window.setTimeout(dismissUndoBanner, UNDO_TIMEOUT_MS);
        elements.input.focus();
    }

    function undoClearConversation() {
        if (!clearedBackup || clearedBackup.length === 0) return;
        const restored = clearedBackup.slice();
        dismissUndoBanner();
        conversationHistory = restored;
        elements.messagesContainer.innerHTML = "";
        restored.forEach(function (entry) {
            appendMessage(entry, true);
        });
        persistHistory();
        syncWelcomeVisibility();
        scrollToBottom(true);
        announce("Previous conversation restored");
    }

    function restoreSessionHistory() {
        const raw = readStorage(window.sessionStorage, STORAGE_KEYS.history);
        if (!raw) {
            syncWelcomeVisibility();
            return;
        }

        try {
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed) || parsed.length === 0) {
                syncWelcomeVisibility();
                return;
            }
            conversationHistory = parsed.filter(function (item) {
                return item && typeof item.content === "string" &&
                    (item.role === "user" || item.role === "assistant" || item.role === "error");
            });
            conversationHistory.forEach(function (entry) {
                appendMessage(entry, true);
            });
            syncWelcomeVisibility();
        } catch {
            writeStorage(window.sessionStorage, STORAGE_KEYS.history, null);
            syncWelcomeVisibility();
        }
    }

    // --------------------------------------------------------------------------
    // Event Wiring
    // --------------------------------------------------------------------------

    elements.form.addEventListener("submit", function (e) {
        e.preventDefault();
        handleSendMessage(elements.input.value);
    });

    elements.input.addEventListener("input", function () {
        autoResizeTextarea();
        updateComposerUI();
    });

    elements.input.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
            e.preventDefault();
            if (!isGenerating && elements.input.value.trim().length > 0) {
                handleSendMessage(elements.input.value);
            }
        }
    });

    elements.stopBtn.addEventListener("click", function () {
        if (activeAbortController) {
            activeAbortController.abort();
        }
    });

    elements.starterButtons.forEach(function (btn) {
        btn.addEventListener("click", function () {
            const prompt = this.getAttribute("data-prompt");
            if (prompt && !isGenerating) {
                handleSendMessage(prompt);
            }
        });
    });

    elements.topicsToggleBtn.addEventListener("click", function () {
        const isOpen = elements.topicsToggleBtn.getAttribute("aria-expanded") === "true";
        setTopicsDrawerOpen(!isOpen);
    });

    elements.topicsCloseBtn.addEventListener("click", function () {
        setTopicsDrawerOpen(false);
        elements.topicsToggleBtn.focus();
    });

    elements.themeToggleBtn.addEventListener("click", toggleTheme);
    elements.clearBtn.addEventListener("click", clearConversation);
    elements.undoClearBtn.addEventListener("click", undoClearConversation);
    elements.dismissUndoBtn.addEventListener("click", dismissUndoBanner);

    elements.chatViewport.addEventListener("scroll", updateScrollBottomButton, { passive: true });
    elements.scrollBottomBtn.addEventListener("click", function () {
        scrollToBottom(false);
    });

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
            if (!elements.topicsDrawer.hidden) {
                setTopicsDrawerOpen(false);
                elements.topicsToggleBtn.focus();
            } else if (!elements.undoBanner.hidden) {
                dismissUndoBanner();
            }
        }
    });

    document.addEventListener("click", function (e) {
        if (
            !elements.topicsDrawer.hidden &&
            !elements.topicsDrawer.contains(e.target) &&
            !elements.topicsToggleBtn.contains(e.target)
        ) {
            setTopicsDrawerOpen(false);
        }
    });

    window.addEventListener("DOMContentLoaded", function () {
        initTheme();
        restoreSessionHistory();
        autoResizeTextarea();
        updateComposerUI();
        checkBackendHealth();
        if (window.self === window.top && isFinePointer()) {
            elements.input.focus();
        }
    });
})();
