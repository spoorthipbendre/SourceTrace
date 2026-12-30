import "./dist/semantic-bundle.js";

const button = document.getElementById("testButton");
const output = document.getElementById("result");

button.addEventListener("click", async () => {

    output.textContent = "Loading semantic model...";
    button.disabled = true;

    try {

        const claim =
            "Design thinking is a human-centered approach to solving problems.";

        const sentences = [
            "Online courses are available for students.",
            "Design thinking puts people at the center of the innovation process.",
            "Solar panels generate electricity from sunlight."
        ];

        const result = await globalThis.sourceTraceSemantic(
            claim,
            sentences
        );

        output.textContent = JSON.stringify(result, null, 2);

        console.log("Browser Semantic Test:", result);

    } catch (error) {

        output.textContent = "Error: " + error.message;
        console.error(error);

    } finally {
        button.disabled = false;
    }

});