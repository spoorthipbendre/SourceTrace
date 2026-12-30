
/*
 * SourceTrace - Automatic Claim Extraction
 * Improved claim capture and citation association
 */

(() => {

    console.log(
        "SourceTrace: Claim extraction engine active."
    );

    let selectedClaim = "";
    let selectedAt = 0;

    let citationContext = null;

    const CLAIM_TIMEOUT = 120000;
    const POPUP_TIMEOUT = 30000;

    // ==========================================
    // CLEAN TEXT
    // ==========================================

    function cleanText(text) {

        return (text || "")
            .replace(/\[Highlight start\]/gi, "")
            .replace(/\[Highlight end\]/gi, "")
            .replace(/[\u2060\u200B\uFEFF]/g, "")
            .replace(/\s+/g, " ")
            .replace(/\s+([,.!?;:])/g, "$1")
            .trim();
    }

    // ==========================================
    // DISPLAY NOTIFICATION
    // ==========================================

    function showNotification(message) {

        document.getElementById(
            "sourcetrace-notification"
        )?.remove();

        const notification =
            document.createElement("div");

        notification.id =
            "sourcetrace-notification";

        notification.textContent = message;

        Object.assign(notification.style, {

            position: "fixed",
            bottom: "25px",
            right: "25px",
            background: "#1d4ed8",
            color: "#ffffff",
            padding: "14px 20px",
            borderRadius: "10px",
            fontSize: "14px",
            fontFamily: "Arial, sans-serif",
            boxShadow: "0 4px 15px rgba(0,0,0,0.2)",
            zIndex: "2147483647",
            maxWidth: "380px",
            pointerEvents: "none"

        });

        document.body.appendChild(notification);

        setTimeout(() => {

            notification.remove();

        }, 5000);
    }

    // ==========================================
    // VALIDATE CLAIM
    // ==========================================

    function isValidClaim(text) {

        if (!text) return false;

        if (
            text.length < 15 ||
            text.length > 1500
        ) {
            return false;
        }

        if (text.split(/\s+/).length < 4) {
            return false;
        }

        const invalidPatterns = [

            /^show all$/i,
            /^show more$/i,
            /^read more$/i,
            /^people also ask$/i,
            /^related searches$/i,
            /^sign in$/i,
            /^feedback$/i,
            /^AI Overview/i

        ];

        return !invalidPatterns.some(
            pattern => pattern.test(text)
        );
    }

    // ==========================================
    // IDENTIFY GOOGLE URL
    // ==========================================

    function isGoogleUrl(url) {

        const host =
            url.hostname.toLowerCase();

        return (

            host === "google.com" ||
            host.endsWith(".google.com") ||
            host === "google.co.in" ||
            host.endsWith(".google.co.in")

        );
    }

    // ==========================================
    // RESOLVE SOURCE URL
    // ==========================================

    function getSourceUrl(link) {

        if (!link?.href) return null;

        try {

            let url = new URL(
                link.href,
                location.href
            );

            // Resolve Google redirect URLs

            if (
                isGoogleUrl(url) &&
                url.pathname === "/url"
            ) {

                const destination =
                    url.searchParams.get("q") ||
                    url.searchParams.get("url");

                if (!destination) return null;

                url = new URL(destination);
            }

            if (
                !["http:", "https:"].includes(
                    url.protocol
                )
            ) {
                return null;
            }

            if (isGoogleUrl(url)) {
                return null;
            }

            return url;

        } catch {

            return null;
        }
    }

    // ==========================================
    // NORMALIZE SOURCE URL
    // ==========================================

    function normalizeSourceUrl(value) {

        try {

            const url = new URL(value);

            url.hash = "";

            return url.href;

        } catch {

            return "";
        }
    }

    // ==========================================
    // CAPTURE MANUAL SELECTION
    // ==========================================

    document.addEventListener(
        "selectionchange",
        () => {

            const selection =
                window.getSelection();

            if (
                !selection ||
                selection.isCollapsed
            ) {
                return;
            }

            const node = selection.anchorNode;

            const element =
                node?.nodeType === Node.ELEMENT_NODE
                    ? node
                    : node?.parentElement;

            // Only capture selections in AI Overview

            if (!element?.closest(".qRuFed")) {
                return;
            }

            const text = cleanText(
                selection.toString()
            );

            if (isValidClaim(text)) {

                selectedClaim = text;
                selectedAt = Date.now();

                console.log(
                    "SourceTrace: Selected claim:",
                    selectedClaim
                );
            }
        }
    );

    // ==========================================
    // EXTRACT SENTENCE UNITS
    // ==========================================

    function extractClaimUnits(text) {

        if (!text) return [];

        const segmenter = new Intl.Segmenter(
            "en",
            {
                granularity: "sentence"
            }
        );

        return Array.from(
            segmenter.segment(text)
        )
            .map(item => cleanText(item.segment))
            .filter(Boolean);
    }

    // ==========================================
    // AUTOMATIC CLAIM EXTRACTION
    // ==========================================

    function extractAutomaticClaim(citation) {

        if (!citation) return "";

        const container =
            citation.closest(".n6owBd");

        if (!container) {

            console.log(
                "SourceTrace: Claim container not found."
            );

            return "";
        }

        let claim =
            container.innerText || "";

        // Remove citation group text

        const citationGroup =
            citation.closest(".notranslate");

        if (
            citationGroup &&
            container.contains(citationGroup) &&
            citationGroup.innerText.trim()
        ) {

            const citationText =
                citationGroup.innerText;

            const index =
                claim.lastIndexOf(citationText);

            if (index !== -1) {

                claim =
                    claim.slice(0, index) +
                    claim.slice(
                        index + citationText.length
                    );
            }
        }

        claim = cleanText(claim);

        if (!isValidClaim(claim)) {
            return "";
        }

        console.log(
            "SourceTrace: Automatic claim extracted:",
            claim
        );

        return claim;
    }

    // ==========================================
    // FIND INLINE CITATION
    // ==========================================

    function findInlineCitation(element) {

        if (!element?.closest) {
            return null;
        }

        const directCitation =
            element.closest("a.PMDqCb");

        if (
            directCitation &&
            directCitation.closest(".n6owBd")
        ) {
            return directCitation;
        }

        // Handle clicks on citation wrapper

        const wrapper = element.closest(
            ".V0Ezib, .YfjC6e, .NMq1me"
        );

        if (wrapper) {

            const citation =
                wrapper.querySelector("a.PMDqCb");

            if (
                citation &&
                citation.closest(".n6owBd")
            ) {
                return citation;
            }
        }

        return null;
    }

    // ==========================================
    // CAPTURE CITATION CONTEXT
    // ==========================================

    function captureCitationContext(citation) {

        const claim =
            extractAutomaticClaim(citation);

        if (!isValidClaim(claim)) {

            citationContext = null;

            return;
        }

        const citationGroup =
            citation.closest(".notranslate") ||
            citation.parentElement;

        const knownSources = new Set();

        const links = [

            citation,

            ...Array.from(
                citationGroup?.querySelectorAll(
                    "a[href]"
                ) || []
            )

        ];

        for (const link of links) {

            const url = getSourceUrl(link);

            if (url) {

                knownSources.add(
                    normalizeSourceUrl(url.href)
                );
            }
        }

        citationContext = {

            claim: claim,

            timestamp: Date.now(),

            searchPage: location.href,

            knownSources: knownSources

        };

        console.log(
            "SourceTrace: Citation context captured:",
            claim
        );

        console.log(
            "SourceTrace: Known sources:",
            Array.from(knownSources)
        );
    }

    // ==========================================
    // CAPTURE BEFORE CITATION POPUP OPENS
    // ==========================================

    document.addEventListener(

        "pointerover",

        event => {

            const citation =
                findInlineCitation(event.target);

            if (!citation) return;

            captureCitationContext(citation);

        },

        true
    );

    document.addEventListener(

        "pointerdown",

        event => {

            const citation =
                findInlineCitation(event.target);

            if (citation) {

                captureCitationContext(citation);
            }

        },

        true
    );

    // ==========================================
    // IDENTIFY POSSIBLE SOURCE POPUP
    // ==========================================

    function isPopupSource(link) {

        return Boolean(

            link.closest(
                '[role="dialog"], ' +
                '[role="tooltip"], ' +
                '[role="menu"], ' +
                '[popover]'
            )

        );
    }

    // ==========================================
    // SELECT BEST AVAILABLE CLAIM
    // ==========================================

    function getClaim(link, sourceUrl) {

        // Priority 1:
        // Direct automatic citation extraction

        const inlineCitation =
            findInlineCitation(link);

        if (inlineCitation) {

            const automaticClaim =
                extractAutomaticClaim(
                    inlineCitation
                );

            if (isValidClaim(automaticClaim)) {

                return {

                    text: automaticClaim,

                    method: "automatic-citation"

                };
            }
        }

        // Priority 2:
        // Previously captured citation context

        const contextIsRecent =

            citationContext &&

            Date.now() -
                citationContext.timestamp <
                POPUP_TIMEOUT &&

            citationContext.searchPage ===
                location.href;

        if (contextIsRecent) {

            const normalizedUrl =
                normalizeSourceUrl(
                    sourceUrl.href
                );

            const knownSource =
                citationContext.knownSources.has(
                    normalizedUrl
                );

            if (
                knownSource ||
                isPopupSource(link)
            ) {

                return {

                    text: citationContext.claim,

                    method: "citation-context"

                };
            }
        }

        // Priority 3:
        // Manual claim selection

        const selectionIsRecent =

            Date.now() - selectedAt <
            CLAIM_TIMEOUT;

        if (

            selectedClaim &&

            selectionIsRecent &&

            (
                link.closest(".qRuFed") ||
                isPopupSource(link)
            )

        ) {

            return {

                text: selectedClaim,

                method: "user-selection"

            };
        }

        // Never guess using the entire search page

        return {

            text: "",

            method: "not-found"

        };
    }

    // ==========================================
    // DETECT SOURCE LINK CLICKS
    // ==========================================

    document.addEventListener(

        "click",

        async function (event) {

            const link = event.target.closest?.(
                "a[href]"
            );

            if (!link) return;

            const sourceUrl =
                getSourceUrl(link);

            if (!sourceUrl) return;

            const claimResult =
                getClaim(link, sourceUrl);

            const claim =
                claimResult.text;

            // ==================================
            // MODIFIED: IGNORE UNRELATED LINKS
            // ==================================

            // Missing claims are a normal condition.
            // Do not generate extension warnings.

            if (!isValidClaim(claim)) {

                console.log(
                    "SourceTrace: Link skipped - no associated AI claim."
                );

                return;
            }

            // Preserve compatibility with highlighter.js

            const evidenceData = {

                claim: claim,

                claims: extractClaimUnits(claim),

                sourceUrl: sourceUrl.href,

                extractionMethod:
                    claimResult.method,

                searchPage: location.href,

                timestamp:
                    new Date().toISOString()

            };

            console.log(
                "=========================="
            );

            console.log(
                "SourceTrace: Claim captured"
            );

            console.log(
                "Claim:",
                claim
            );

            console.log(
                "Claim units:",
                evidenceData.claims
            );

            console.log(
                "Extraction method:",
                claimResult.method
            );

            console.log(
                "Source URL:",
                sourceUrl.href
            );

            console.log(
                "Evidence record:",
                evidenceData
            );

            console.log(
                "=========================="
            );

            // ==========================================
            // SAVE BEFORE SOURCE NAVIGATION
            // ==========================================

            const normalClick =

                event.button === 0 &&

                !event.ctrlKey &&

                !event.metaKey &&

                !event.shiftKey &&

                !event.altKey;

            let sourceTab = null;

            if (normalClick) {

                event.preventDefault();

                event.stopImmediatePropagation();

                // Open a temporary blank tab

                sourceTab = window.open(

                    "about:blank",

                    "_blank"

                );

                if (sourceTab) {

                    sourceTab.opener = null;
                }
            }

            try {

                await chrome.storage.local.set({

                    latestEvidence: evidenceData

                });

                console.log(
                    "SourceTrace: Evidence saved successfully."
                );

                showNotification(
                    "SourceTrace: Claim captured successfully."
                );

            } catch (error) {

                console.error(

                    "SourceTrace: Storage error:",

                    error

                );

                showNotification(
                    "SourceTrace: Unable to save evidence."
                );

            } finally {

                // Open source only after storage attempt

                if (normalClick) {

                    if (sourceTab) {

                        sourceTab.location.href =
                            sourceUrl.href;

                    } else {

                        location.assign(
                            sourceUrl.href
                        );
                    }
                }
            }
        },

        true
    );

    // ==========================================
    // CLEAR CLAIM CONTEXT
    // ==========================================

    document.addEventListener(

        "keydown",

        event => {

            if (event.key === "Escape") {

                selectedClaim = "";

                selectedAt = 0;

                citationContext = null;

                console.log(
                    "SourceTrace: Claim context cleared."
                );
            }
        }
    );

    // ==========================================
    // INITIALIZATION
    // ==========================================

    showNotification(
        "SourceTrace: Claim extraction ready."
    );

})();
