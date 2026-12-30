import "./dist/semantic-bundle.js";

console.log("SourceTrace: Offscreen AI engine ready.");

chrome.runtime.onMessage.addListener(
    (message, sender, sendResponse) => {

        if (message.type !== "SEMANTIC_INFERENCE") {
            return;
        }

        (async () => {
            try {

                console.log(
                    "SourceTrace: Semantic matching started."
                );

                const result =
                    await globalThis.sourceTraceSemantic(
                        message.claim,
                        message.sentences
                    );

                console.log(
                    "SourceTrace: Semantic result:",
                    result
                );

                sendResponse({
                    success: true,
                    result: result
                });

            } catch (error) {

                console.error(
                    "SourceTrace AI error:",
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