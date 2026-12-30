
import { pipeline } from "@huggingface/transformers";

let extractorPromise = null;

// Load the pretrained semantic model
async function loadModel() {
    if (!extractorPromise) {
        console.log("SourceTrace: Loading semantic model...");

        extractorPromise = pipeline(
            "feature-extraction",
            "Xenova/all-MiniLM-L6-v2",
            { dtype: "q8" }
        ).catch(error => {
            extractorPromise = null;
            throw error;
        });
    }

    return extractorPromise;
}

// Calculate cosine similarity
function cosineSimilarity(a, b) {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
        dotProduct += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
    }

    const denominator = Math.sqrt(normA) * Math.sqrt(normB);

    return denominator ? dotProduct / denominator : 0;
}

// Find the most relevant evidence sentence
export async function findSemanticEvidence(claim, sentences) {

    const candidates = sentences.filter(
        sentence => typeof sentence === "string"
            && sentence.trim().length > 20
    );

    if (!claim.trim() || candidates.length === 0) {
        return {
            found: false,
            evidence: "",
            score: 0
        };
    }

    const extractor = await loadModel();

    const claimEmbedding = await extractor(claim, {
        pooling: "mean",
        normalize: true
    });

    let bestEvidence = "";
    let bestScore = -1;

    for (const sentence of candidates) {

        const sentenceEmbedding = await extractor(sentence, {
            pooling: "mean",
            normalize: true
        });

        const score = cosineSimilarity(
            claimEmbedding.data,
            sentenceEmbedding.data
        );

        if (score > bestScore) {
            bestScore = score;
            bestEvidence = sentence;
        }
    }

    return {
        found: bestScore >= 0.50,
        evidence: bestEvidence,
        score: bestScore
    };
}
