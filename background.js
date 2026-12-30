// SourceTrace - Background Service Worker

importScripts("matcher.js");

console.log("SourceTrace: Background service is running.");

let creatingOffscreen = null;

// Create offscreen AI processing document
async function setupOffscreen() {

    const offscreenUrl =
        chrome.runtime.getURL("offscreen.html");

    const contexts = await chrome.runtime.getContexts({
        contextTypes: ["OFFSCREEN_DOCUMENT"],
        documentUrls: [offscreenUrl]
    });

    if (contexts.length > 0) {
        return;
    }

    if (!creatingOffscreen) {

        creatingOffscreen = chrome.offscreen.createDocument({
            url: "offscreen.html",
            reasons: ["WORKERS"],
            justification:
                "Run local semantic AI evidence matching."
        });
    }

    try {
        await creatingOffscreen;
    } finally {
        creatingOffscreen = null;
    }
}

// Receive semantic matching requests
chrome.runtime.onMessage.addListener(
    (message, sender, sendResponse) => {

        if (message.type !== "FIND_SEMANTIC_EVIDENCE") {
            return;
        }

        (async () => {

            try {

                await setupOffscreen();

                console.log(
                    "SourceTrace: Sending claim to AI engine."
                );

                const response =
                    await chrome.runtime.sendMessage({
                        type: "SEMANTIC_INFERENCE",
                        claim: message.claim,
                        sentences: message.sentences
                    });

                sendResponse(response);

            } catch (error) {

                console.error(
                    "SourceTrace: Semantic processing failed.",
                    error
                );

                sendResponse({
                    success: false,
                    error: error.message
                });
            }

        })();

        return true;
    }
);

// Listen for captured claims
chrome.storage.onChanged.addListener(
    (changes, areaName) => {

        if (areaName !== "local") return;

        if (changes.latestEvidence) {

            const data = changes.latestEvidence.newValue;

            if (!data) return;

            console.log("========================");
            console.log("SourceTrace: Claim received");
            console.log("Claim:", data.claim);
            console.log("Source URL:", data.sourceUrl);
            console.log("========================");
        }
    }
);