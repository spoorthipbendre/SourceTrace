
 // SourceTrace - Hybrid Semantic AI Evidence Highlighter

(async function () {

    // ==========================================
    // 1. RETRIEVE CAPTURED CLAIM AND SOURCE
    // ==========================================

    const data = await chrome.storage.local.get(
        "latestEvidence"
    );

    const record = data.latestEvidence;

    if (!record || !record.claim || !record.sourceUrl) {
        return;
    }

    const age = Date.now() -
        new Date(record.timestamp).getTime();

    if (!Number.isFinite(age) || age > 120000 || age < 0) {
        return;
    }

    function normalizeUrl(value) {

        const url = new URL(value);

        return url.hostname.replace(/^www\./, "") +
            url.pathname.replace(/\/$/, "") +
            url.search;
    }

    if (
        normalizeUrl(location.href) !==
        normalizeUrl(record.sourceUrl)
    ) {
        return;
    }

    console.log("SourceTrace: Source webpage detected.");
    console.log("SourceTrace: Captured claim:", record.claim);

    showStatus("SourceTrace: AI is locating evidence...");

    // ==========================================
    // 2. CONTENT FILTERING
    // ==========================================

    const excludedSelector = [
        "header",
        "footer",
        "nav",
        "aside",
        "script",
        "style",
        "noscript",
        "[hidden]",
        "[aria-hidden='true']",
        "[role='navigation']",
        "[role='banner']",
        "[role='contentinfo']",
        "#footer",
        ".footer",
        ".site-footer",
        ".mw-footer",
        ".sidebar",
        ".breadcrumb",
        ".copyright",
        ".references",
        ".reflist",
        "#sourcetrace-status",
        "#sourcetrace-notification"
    ].join(",");

    function isReadable(element) {

        if (element.closest(excludedSelector)) {
            return false;
        }

        if (!element.getClientRects().length) {
            return false;
        }

        const style = getComputedStyle(element);

        if (
            style.display === "none" ||
            style.visibility === "hidden"
        ) {
            return false;
        }

        return true;
    }

    function isUnrelatedText(text) {

        return /^(last\s+updated|page\s+updated|last\s+modified|copyright|all\s+rights\s+reserved|privacy\s+policy|terms\s+of\s+use|designed\s+by|website\s+policy|skip\s+to\s+main\s+content|follow\s+us|contact\s+us)/i
            .test(text.trim());
    }

    function normalizeText(text) {

        return text
            .replace(/\s+/g, " ")
            .trim();
    }

    // ==========================================
    // 3. DATE NORMALIZATION
    // ==========================================

    function extractDates(text) {

        const months = {
            jan: "01",
            feb: "02",
            mar: "03",
            apr: "04",
            may: "05",
            jun: "06",
            jul: "07",
            aug: "08",
            sep: "09",
            oct: "10",
            nov: "11",
            dec: "12"
        };

        const dates = new Set();

        const monthPattern =
            "(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)";

        const dayFirst = new RegExp(
            "\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+" +
            monthPattern +
            "\\s*,?\\s*(\\d{4})\\b",
            "gi"
        );

        const monthFirst = new RegExp(
            "\\b" + monthPattern +
            "\\s+(\\d{1,2})(?:st|nd|rd|th)?\\s*,?\\s*(\\d{4})\\b",
            "gi"
        );

        function addDate(year, month, day) {

            const monthNumber =
                months[month.toLowerCase().slice(0, 3)];

            if (!monthNumber) return;

            const value =
                `${year}-${monthNumber}-${String(day).padStart(2, "0")}`;

            const parsed = new Date(
                value + "T00:00:00Z"
            );

            if (
                Number.isFinite(parsed.getTime()) &&
                parsed.toISOString().slice(0, 10) === value
            ) {
                dates.add(value);
            }
        }

        for (const match of text.matchAll(dayFirst)) {

            addDate(
                match[3],
                match[2],
                match[1]
            );
        }

        for (const match of text.matchAll(monthFirst)) {

            addDate(
                match[3],
                match[1],
                match[2]
            );
        }

        return [...dates];
    }

    // ==========================================
    // 4. EVENT IDENTIFICATION
    // ==========================================

    function detectEvent(text) {

        if (
            /\b(crash(?:ed)?|fail(?:ed|ure)?|lost communication|loss of communication|hard landing)\b/i
                .test(text)
        ) {
            return "failure";
        }

        if (
            /\b(orbital insertion|lunar orbit insertion|entered lunar orbit|inserted into lunar orbit)\b/i
                .test(text)
        ) {
            return "orbit";
        }

        if (
            /\b(launch(?:ed|ing)?|lift[\s-]?off|blast(?:ed)? off)\b/i
                .test(text)
        ) {
            return "launch";
        }

        if (
            /\b(landing|landed|touchdown|touched down)\b/i
                .test(text)
        ) {
            return "landing";
        }

        return null;
    }

    function isPlannedEvent(text) {

        return /\b(scheduled|expected|planned|proposed|will be launched|will launch|intended to launch|set to launch)\b/i
            .test(text);
    }

    // ==========================================
    // 5. FACTUAL CONSISTENCY VALIDATION
    // ==========================================

    function validateCandidate(claim, evidence) {

        // Reject unrelated website information

        if (isUnrelatedText(evidence)) {
            return false;
        }

        const claimEvent = detectEvent(claim);
        const evidenceEvent = detectEvent(evidence);

        // Reject different event categories

        if (
            claimEvent &&
            evidenceEvent &&
            claimEvent !== evidenceEvent
        ) {
            return false;
        }

        // Reject scheduled events when the claim
        // describes an actual completed event

        if (
            claimEvent &&
            !isPlannedEvent(claim) &&
            isPlannedEvent(evidence)
        ) {
            return false;
        }

        // Compare normalized dates

        const claimDates = extractDates(claim);
        const evidenceDates = extractDates(evidence);

        if (claimDates.length > 0) {

            if (evidenceDates.length === 0) {
                return false;
            }

            const dateMatches = claimDates.some(date =>
                evidenceDates.includes(date)
            );

            if (!dateMatches) {
                return false;
            }
        }

        return true;
    }

    // ==========================================
    // 6. SMART WEBPAGE CONTENT EXTRACTION
    // ==========================================

    const article =
        document.querySelector(".mw-parser-output") ||
        document.querySelector("article") ||
        document.querySelector("main") ||
        document.querySelector("[role='main']") ||
        document.body;

    function collectReadableBlocks(root) {

        const selector =
            "p, li, blockquote, td, dd, h2, h3, div";

        return Array.from(
            root.querySelectorAll(selector)
        ).filter(element => {

            if (!isReadable(element)) {
                return false;
            }

            // Avoid collecting large nested containers

            if (element.querySelector(selector)) {
                return false;
            }

            const text =
                element.innerText?.trim() || "";

            if (
                text.length < 20 ||
                text.length > 4000
            ) {
                return false;
            }

            if (isUnrelatedText(text)) {
                return false;
            }

            return true;
        });
    }

    let paragraphs = collectReadableBlocks(article);

    // Fallback extraction

    if (paragraphs.length === 0) {

        paragraphs = collectReadableBlocks(
            document.body
        );
    }

    console.log(
        "SourceTrace: Readable content blocks:",
        paragraphs.length
    );

    // ==========================================
    // 7. SENTENCE EXTRACTION
    // ==========================================

    let bestMatch = null;
    let bestParagraph = null;
    let highestScore = 0;

    const candidates = [];

    const segmenter = new Intl.Segmenter("en", {
        granularity: "sentence"
    });

    for (const paragraph of paragraphs) {

        const segments = segmenter.segment(
            paragraph.innerText
        );

        for (const segment of segments) {

            const sentence = segment.segment.trim();

            if (
                sentence.length >= 20 &&
                !isUnrelatedText(sentence) &&
                validateCandidate(record.claim, sentence)
            ) {

                candidates.push({
                    text: sentence,
                    paragraph: paragraph
                });
            }
        }
    }

    if (candidates.length === 0) {

        showStatus(
            "SourceTrace: No suitable evidence passed the factual checks."
        );

        return;
    }

    console.log(
        "SourceTrace: Valid candidates:",
        candidates.length
    );

    console.log(
        "SourceTrace: Claim dates:",
        extractDates(record.claim)
    );

    console.log(
        "SourceTrace: Claim event:",
        detectEvent(record.claim)
    );

    // ==========================================
    // 8. SEMANTIC AI MATCHING
    // ==========================================

    try {

        const response = await chrome.runtime.sendMessage({

            type: "FIND_SEMANTIC_EVIDENCE",

            claim: record.claim,

            sentences: candidates.map(
                item => item.text
            )

        });

        console.log(
            "SourceTrace: AI response:",
            response
        );

        if (!response?.success) {

            throw new Error(
                response?.error ||
                "Semantic engine did not return a result."
            );
        }

        if (response.result?.found) {

            const result = response.result;

            const matchedCandidate = candidates.find(
                item =>
                    normalizeText(item.text) ===
                    normalizeText(result.evidence || "")
            );

            if (
                matchedCandidate &&
                validateCandidate(
                    record.claim,
                    matchedCandidate.text
                )
            ) {

                bestMatch = matchedCandidate.text;

                bestParagraph =
                    matchedCandidate.paragraph;

                highestScore = result.score;
            }
        }

    } catch (error) {

        console.error(
            "SourceTrace: AI matching failed:",
            error
        );

        showStatus(
            "SourceTrace: AI processing failed. Check console."
        );

        return;
    }

    // ==========================================
    // 9. HANDLE NO MATCH
    // ==========================================

    if (!bestMatch || !bestParagraph) {

        showStatus(
            "SourceTrace: No reliable evidence candidate found."
        );

        return;
    }

    // ==========================================
    // 10. LOCATE EXACT SENTENCE IN DOM
    // ==========================================

    function createEvidenceRange(paragraph, evidence) {

        const walker = document.createTreeWalker(
            paragraph,
            NodeFilter.SHOW_TEXT
        );

        const positions = [];

        let combinedText = "";
        let node;

        while ((node = walker.nextNode())) {

            const parent = node.parentElement;

            if (!parent) continue;

            if (parent.closest(excludedSelector)) {
                continue;
            }

            const computedStyle =
                getComputedStyle(parent);

            if (
                computedStyle.display === "none" ||
                computedStyle.visibility === "hidden"
            ) {
                continue;
            }

            const text = node.textContent;

            for (let i = 0; i < text.length; i++) {

                const character = text[i];

                if (/\s/.test(character)) {

                    if (
                        combinedText.length === 0 ||
                        combinedText.endsWith(" ")
                    ) {
                        continue;
                    }

                    combinedText += " ";

                } else {

                    combinedText += character;
                }

                positions.push({
                    node: node,
                    offset: i
                });
            }
        }

        const target = normalizeText(evidence);

        if (!target) return null;

        const start = combinedText.indexOf(target);

        if (start === -1) {
            return null;
        }

        const end = start + target.length - 1;

        const first = positions[start];
        const last = positions[end];

        if (!first || !last) {
            return null;
        }

        const range = document.createRange();

        range.setStart(
            first.node,
            first.offset
        );

        range.setEnd(
            last.node,
            last.offset + 1
        );

        return range;
    }

    // ==========================================
    // 11. CREATE HIGHLIGHT STYLE
    // ==========================================

    function ensureHighlightStyle() {

        if (document.getElementById(
            "sourcetrace-persistent-style"
        )) {
            return;
        }

        const style = document.createElement("style");

        style.id = "sourcetrace-persistent-style";

        style.textContent = `
            ::highlight(sourcetrace) {
                background-color: #ffeb3b;
                color: #000000;
            }
        `;

        document.head.appendChild(style);
    }

    // ==========================================
    // 12. APPLY EXACT EVIDENCE HIGHLIGHT
    // ==========================================

    let fallbackParagraph = null;
    let fallbackOriginalStyles = null;

    function clearFallback() {

        if (!fallbackParagraph) return;

        for (const item of fallbackOriginalStyles || []) {

            if (item.value) {

                fallbackParagraph.style.setProperty(
                    item.name,
                    item.value,
                    item.priority
                );

            } else {

                fallbackParagraph.style.removeProperty(
                    item.name
                );
            }
        }

        fallbackParagraph = null;
        fallbackOriginalStyles = null;
    }

    function applyHighlight(paragraph) {

        const range = createEvidenceRange(
            paragraph,
            bestMatch
        );

        // Exact sentence highlighting

        if (
            range &&
            window.Highlight &&
            CSS.highlights
        ) {

            ensureHighlightStyle();

            CSS.highlights.set(
                "sourcetrace",
                new Highlight(range)
            );

            clearFallback();

            return true;
        }

        // Remove stale exact highlight

        CSS.highlights?.delete("sourcetrace");

        // Paragraph-level fallback

        if (fallbackParagraph !== paragraph) {

            clearFallback();

            fallbackOriginalStyles = [
                "background-color",
                "outline"
            ].map(name => ({
                name: name,
                value: paragraph.style.getPropertyValue(name),
                priority: paragraph.style.getPropertyPriority(name)
            }));

            fallbackParagraph = paragraph;
        }

        paragraph.style.setProperty(
            "background-color",
            "#fff59d",
            "important"
        );

        paragraph.style.setProperty(
            "outline",
            "2px solid #eab308",
            "important"
        );

        return false;
    }

    // ==========================================
    // 13. MAINTAIN PERSISTENT HIGHLIGHT
    // ==========================================

    function maintainHighlight() {

        let target = bestParagraph;

        if (
            !target.isConnected ||
            !isReadable(target) ||
            !normalizeText(target.innerText).includes(
                normalizeText(bestMatch)
            )
        ) {

            const currentParagraphs =
                collectReadableBlocks(
                    article.isConnected
                        ? article
                        : document.body
                );

            target = currentParagraphs.find(p =>

                normalizeText(p.innerText).includes(
                    normalizeText(bestMatch)
                )

            );
        }

        if (!target) {

            CSS.highlights?.delete("sourcetrace");

            clearFallback();

            return null;
        }

        bestParagraph = target;

        return applyHighlight(target);
    }

    const exactHighlight = maintainHighlight();

    if (exactHighlight === null) {

        showStatus(
            "SourceTrace: Evidence location is no longer available."
        );

        return;
    }

    // ==========================================
    // 14. RESTORE HIGHLIGHT ON DOM CHANGES
    // ==========================================

    let highlightTimer;

    const observer = new MutationObserver(() => {

        clearTimeout(highlightTimer);

        highlightTimer = setTimeout(
            maintainHighlight,
            300
        );
    });

    observer.observe(document.body, {

        childList: true,
        subtree: true,
        characterData: true

    });

    window.addEventListener("pagehide", () => {

        observer.disconnect();

        clearTimeout(highlightTimer);

    }, { once: true });

    // ==========================================
    // 15. AUTOMATIC SCROLL TO EVIDENCE
    // ==========================================

    const evidenceRange = createEvidenceRange(
        bestParagraph,
        bestMatch
    );

    if (evidenceRange) {

        const rect =
            evidenceRange.getBoundingClientRect();

        if (rect.width || rect.height) {

            window.scrollTo({

                top:
                    window.scrollY +
                    rect.top -
                    window.innerHeight / 2 +
                    rect.height / 2,

                behavior: "smooth"

            });

        } else {

            bestParagraph.scrollIntoView({

                behavior: "smooth",
                block: "center"

            });
        }

    } else {

        bestParagraph.scrollIntoView({

            behavior: "smooth",
            block: "center"

        });
    }

    // ==========================================
    // 16. DISPLAY FINAL STATUS
    // ==========================================

    showStatus(

        exactHighlight

            ? "SourceTrace: AI evidence candidate highlighted."

            : "SourceTrace: Candidate paragraph highlighted."

    );

    // ==========================================
    // 17. DEBUGGING INFORMATION
    // ==========================================

    console.log("============================");

    console.log(
        "SourceTrace: Hybrid matching completed."
    );

    console.log(
        "SourceTrace: Original claim:",
        record.claim
    );

    console.log(
        "SourceTrace: Evidence candidate:",
        bestMatch
    );

    console.log(
        "SourceTrace: Similarity score:",
        highestScore
    );

    console.log(
        "SourceTrace: Claim dates:",
        extractDates(record.claim)
    );

    console.log(
        "SourceTrace: Evidence dates:",
        extractDates(bestMatch)
    );

    console.log(
        "SourceTrace: Evidence event:",
        detectEvent(bestMatch)
    );

    console.log("============================");

    // ==========================================
    // 18. STATUS NOTIFICATION
    // ==========================================

    function showStatus(message) {

        document.getElementById(
            "sourcetrace-status"
        )?.remove();

        const box = document.createElement("div");

        box.id = "sourcetrace-status";

        box.textContent = message;

        Object.assign(box.style, {

            position: "fixed",

            bottom: "25px",

            right: "25px",

            background: "#1d4ed8",

            color: "white",

            padding: "15px 20px",

            borderRadius: "10px",

            fontFamily: "Arial, sans-serif",

            fontSize: "14px",

            maxWidth: "380px",

            zIndex: "2147483647",

            boxShadow: "0 4px 15px rgba(0,0,0,0.2)",

            pointerEvents: "none"

        });

        document.body.appendChild(box);
    }

})().catch(error => {

    console.error("SourceTrace:", error);

});
