
import { findSemanticEvidence } from "./semantic.mjs";

const tests = [
    {
        topic: "Design Thinking",
        claim: "Design thinking is a human-centered approach to solving problems.",
        sentences: [
            "Online courses are available for students.",
            "Design thinking puts people at the center of the innovation process.",
            "Solar panels generate electricity."
        ]
    },
    {
        topic: "Space",
        claim: "The Moon shines because it reflects sunlight.",
        sentences: [
            "Earth revolves around the Sun.",
            "Moonlight is sunlight reflected from the lunar surface.",
            "Mars has two natural satellites."
        ]
    },
    {
        topic: "Technology",
        claim: "Artificial intelligence enables machines to learn from data.",
        sentences: [
            "Computers require electrical power.",
            "Machine learning systems identify patterns using training data.",
            "Websites contain HTML elements."
        ]
    },
    {
        topic: "Environment",
        claim: "Trees help reduce carbon dioxide in the atmosphere.",
        sentences: [
            "Forests provide shelter for wildlife.",
            "Plants absorb atmospheric carbon dioxide during photosynthesis.",
            "Plastic waste pollutes oceans."
        ]
    },
    {
        topic: "No relevant evidence",
        claim: "The Moon reflects sunlight.",
        sentences: [
            "Students attend classes every morning.",
            "Rice is cultivated in agricultural fields.",
            "Computers store information on hard drives."
        ]
    }
];

for (const test of tests) {
    console.log("\n================================");
    console.log("Topic:", test.topic);
    console.log("Claim:", test.claim);

    try {
        const result = await findSemanticEvidence(
            test.claim,
            test.sentences
        );

        console.log("Found:", result.found);
        console.log("Evidence:", result.evidence);
        console.log("Similarity:", result.score.toFixed(4));

    } catch (error) {
        console.error("Error:", error);
    }
}
