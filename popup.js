
const claimInput = document.getElementById("claim");
const sourceInput = document.getElementById("sourceUrl");
const passageInput = document.getElementById("passage");

const generateBtn = document.getElementById("generateBtn");
const copyBtn = document.getElementById("copyBtn");
const openBtn = document.getElementById("openBtn");

const result = document.getElementById("result");
const message = document.getElementById("message");
const evidenceLink = document.getElementById("evidenceLink");

// Generate the direct evidence link
generateBtn.addEventListener("click", function () {

    const claim = claimInput.value.trim();
    const sourceUrl = sourceInput.value.trim();
    const passage = passageInput.value.trim();

    if (!claim || !sourceUrl || !passage) {
        alert("Please fill in all three fields.");
        return;
    }

    try {
        const url = new URL(sourceUrl);

        if (url.protocol !== "https:" && url.protocol !== "http:") {
            alert("Please enter a valid webpage URL.");
            return;
        }

        // Create a text fragment link
        url.hash = ":~:text=" + encodeURIComponent(passage);

        const generatedLink = url.toString();

        evidenceLink.value = generatedLink;

        result.style.display = "block";
        message.textContent = "Evidence link generated successfully!";

    } catch (error) {
        alert("Invalid URL. Please enter a valid webpage address.");
    }
});

// Copy the generated link
copyBtn.addEventListener("click", async function () {

    if (!evidenceLink.value) {
        alert("Generate an evidence link first.");
        return;
    }

    try {
        await navigator.clipboard.writeText(evidenceLink.value);
        message.textContent = "Evidence link copied successfully!";
    } catch (error) {
        message.textContent = "Unable to copy. Please copy the link manually.";
    }
});

// Open the evidence link in a new tab
openBtn.addEventListener("click", function () {

    if (!evidenceLink.value) {
        alert("Generate an evidence link first.");
        return;
    }

    chrome.tabs.create({
        url: evidenceLink.value
    });
});
