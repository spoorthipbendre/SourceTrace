
/*
 * SourceTrace - Advanced Evidence Matching Engine
 * Version 5.0 - Hybrid Rule-Based Matching
 *
 * Features:
 * - Text normalization
 * - Date normalization
 * - Synonym matching
 * - Keyword similarity
 * - Claim coverage
 * - Numerical consistency checks
 * - Partial evidence detection
 * - Multiple evidence candidates
 * - Adjacent sentence matching
 */

// ==========================================
// CONFIGURATION
// ==========================================

const MATCH_CONFIG = {

    STRONG_THRESHOLD: 0.65,

    PARTIAL_THRESHOLD: 0.38,

    MIN_SENTENCE_LENGTH: 12,

    MAX_CANDIDATES: 5

};

// ==========================================
// STOP WORDS
// ==========================================

const stopWords = new Set([

    "a", "an", "the", "is", "are", "was", "were",
    "of", "to", "in", "on", "for", "and", "or",
    "with", "by", "as", "at", "from", "that",
    "this", "it", "be", "can", "has", "have",
    "had", "which", "their", "its", "been",
    "being", "will", "would", "could", "should",
    "also", "such", "these", "those", "into"

]);

// ==========================================
// BASIC SYNONYM DICTIONARY
// ==========================================

const synonymGroups = [

    ["launch", "launched", "launches",
     "launching", "liftoff", "lift off",
     "lifted off"],

    ["invent", "invented", "inventor",
     "invention"],

    ["develop", "developed", "developing",
     "development"],

    ["discover", "discovered", "discovery"],

    ["use", "uses", "used", "using", "utilize",
     "utilized", "utilizes"],

    ["start", "started", "begin", "began",
     "commenced"],

    ["end", "ended", "finish", "finished"],

    ["increase", "increased", "increases",
     "rise", "rose", "growth"],

    ["decrease", "decreased", "decreases",
     "decline", "reduced", "reduction"],

    ["approximately", "approximate",
     "about", "around", "roughly"],

    ["study", "studies", "studied",
     "investigate", "investigated"],

    ["produce", "produces", "produced",
     "generate", "generates", "generated"],

    ["transfer", "transfers", "transferred",
     "transmission", "transmit"],

    ["wireless", "contactless"],

    ["kilometer", "kilometers",
     "kilometre", "kilometres", "km"],

    ["meter", "meters",
     "metre", "metres"],

    ["second", "seconds", "sec"],

    ["percent", "percentage"],

    ["objective", "objectives",
     "goal", "goals", "purpose"],

    ["symptom", "symptoms"],

    ["benefit", "benefits", "advantage",
     "advantages"]

];

const synonymMap = new Map();

synonymGroups.forEach(group => {

    group.forEach(word => {

        synonymMap.set(word, group[0]);

    });

});

// ==========================================
// MONTH NORMALIZATION
// ==========================================

const monthMap = {

    january: "01",
    jan: "01",

    february: "02",
    feb: "02",

    march: "03",
    mar: "03",

    april: "04",
    apr: "04",

    may: "05",

    june: "06",
    jun: "06",

    july: "07",
    jul: "07",

    august: "08",
    aug: "08",

    september: "09",
    sep: "09",
    sept: "09",

    october: "10",
    oct: "10",

    november: "11",
    nov: "11",

    december: "12",
    dec: "12"

};

function normalizeDates(text) {

    const months = Object.keys(monthMap)
        .sort((a, b) => b.length - a.length)
        .join("|");

    // Example: July 22, 2019

    const monthFirst = new RegExp(

        "\\b(" + months + ")" +
        "\\.?\\s+(\\d{1,2})" +
        "(?:st|nd|rd|th)?" +
        ",?\\s+(\\d{4})\\b",

        "gi"

    );

    text = text.replace(

        monthFirst,

        (match, month, day, year) => {

            if (Number(day) < 1 ||
                Number(day) > 31) {

                return match;
            }

            return "date" + year +
                monthMap[month.toLowerCase()] +
                day.padStart(2, "0");

        }

    );

    // Example: 22nd July 2019

    const dayFirst = new RegExp(

        "\\b(\\d{1,2})" +
        "(?:st|nd|rd|th)?\\s+" +
        "(" + months + ")" +
        "\\.?,?\\s+(\\d{4})\\b",

        "gi"

    );

    text = text.replace(

        dayFirst,

        (match, day, month, year) => {

            if (Number(day) < 1 ||
                Number(day) > 31) {

                return match;
            }

            return "date" + year +
                monthMap[month.toLowerCase()] +
                day.padStart(2, "0");

        }

    );

    return text;

}

// ==========================================
// NORMALIZE TEXT
// ==========================================

function normalizeText(text) {

    let normalized = String(text || "")

        .normalize("NFKC")

        .toLowerCase()

        .replace(/\[highlight start\]/gi, "")

        .replace(/\[highlight end\]/gi, "")

        .replace(/[\u2060\u200B\uFEFF]/g, "")

        .replace(/[–—−]/g, "-")

        .replace(/(\d),(?=\d{3}\b)/g, "$1")

        .replace(/%/g, " percent ")

        .replace(/°\s*c\b/gi, " celsius ")

        .replace(/°\s*f\b/gi, " fahrenheit ");

    normalized = normalizeDates(normalized);

    // Normalize selected multi-word expressions

    normalized = normalized

        .replace(/\blifted off\b/g, "launch")

        .replace(/\blift off\b/g, "launch")

        .replace(/\bper cent\b/g, "percent")

        .replace(/\bwithout physical contact\b/g,
            "contactless")

        .replace(/\s+/g, " ")

        .trim();

    return normalized;

}

// ==========================================
// TOKENIZATION
// ==========================================

function tokenize(text) {

    const normalized = normalizeText(text);

    const words = normalized.match(

        /\p{L}[\p{L}\p{N}]*|\d+(?:\.\d+)?/gu

    ) || [];

    return words

        .filter(word =>

            !stopWords.has(word) &&

            (
                word.length > 1 ||
                /^\d$/.test(word)
            )

        )

        .map(word =>

            synonymMap.get(word) || word

        );

}

// ==========================================
// EXTRACT NUMERICAL INFORMATION
// ==========================================

function extractNumbers(text) {

    const normalized = normalizeText(text);

    const numbers = normalized.match(

        /\bdate\d{8}\b|\b\d+(?:\.\d+)?\b/g

    ) || [];

    return new Set(numbers);

}

// ==========================================
// NUMERICAL CONSISTENCY
// ==========================================

function calculateNumberConsistency(

    claim,

    sentence

) {

    const claimNumbers = extractNumbers(claim);

    const sourceNumbers = extractNumbers(sentence);

    if (claimNumbers.size === 0) {

        return 1;

    }

    let matched = 0;

    claimNumbers.forEach(number => {

        if (sourceNumbers.has(number)) {

            matched++;

        }

    });

    return matched / claimNumbers.size;

}

// ==========================================
// NEGATION CHECK
// ==========================================

function hasNegation(text) {

    return /\b(not|never|cannot|no|neither|without)\b/i

        .test(text);

}

// ==========================================
// CALCULATE MATCH DETAILS
// ==========================================

function calculateMatchDetails(claim, sentence) {

    const claimWords = new Set(tokenize(claim));

    const sentenceWords = new Set(tokenize(sentence));

    if (!claimWords.size || !sentenceWords.size) {

        return {

            score: 0,

            coverage: 0,

            similarity: 0,

            numericalConsistency: 0,

            matchedWords: [],

            numericalMismatch: false,

            negationMismatch: false

        };

    }

    const matchedWords = [];

    claimWords.forEach(word => {

        if (sentenceWords.has(word)) {

            matchedWords.push(word);

        }

    });

    const matchingWords = matchedWords.length;

    // Cosine similarity

    const similarity = matchingWords /

        Math.sqrt(

            claimWords.size * sentenceWords.size

        );

    // Percentage of claim keywords found

    const coverage = matchingWords /

        claimWords.size;

    // Percentage of source keywords matched

    const precision = matchingWords /

        sentenceWords.size;

    const numericalConsistency =

        calculateNumberConsistency(

            claim,

            sentence

        );

    // Hybrid relevance score

    let score =

        (similarity * 0.45) +

        (coverage * 0.40) +

        (precision * 0.15);

    const claimNumbers = extractNumbers(claim);

    const sourceNumbers = extractNumbers(sentence);

    const numericalMismatch =

        claimNumbers.size > 0 &&

        sourceNumbers.size > 0 &&

        numericalConsistency < 1;

    // Penalize missing numerical evidence

    if (claimNumbers.size > 0) {

        score *=

            0.65 + (numericalConsistency * 0.35);

    }

    // Detect different dates conservatively

    const claimDates = [...claimNumbers]

        .filter(value => value.startsWith("date"));

    const sourceDates = [...sourceNumbers]

        .filter(value => value.startsWith("date"));

    const dateMismatch =

        claimDates.length > 0 &&

        sourceDates.length > 0 &&

        !claimDates.some(date =>

            sourceDates.includes(date)

        );

    if (dateMismatch) {

        score *= 0.35;

    }

    // Basic negation warning

    const negationMismatch =

        hasNegation(claim) !== hasNegation(sentence);

    if (negationMismatch) {

        score *= 0.65;

    }

    // Require more than one matching keyword

    if (matchingWords < 2) {

        score *= 0.30;

    }

    score = Math.max(0, Math.min(1, score));

    return {

        score: score,

        coverage: coverage,

        similarity: similarity,

        precision: precision,

        numericalConsistency: numericalConsistency,

        matchedWords: matchedWords,

        numericalMismatch: numericalMismatch,

        dateMismatch: dateMismatch,

        negationMismatch: negationMismatch

    };

}

// ==========================================
// BACKWARD COMPATIBILITY
// ==========================================

function calculateSimilarity(claim, sentence) {

    return calculateMatchDetails(

        claim,

        sentence

    ).score;

}

// ==========================================
// EXTRACT SOURCE SENTENCES
// ==========================================

function extractSentences(text) {

    if (!text) return [];

    const segmenter = new Intl.Segmenter(

        "en",

        {

            granularity: "sentence"

        }

    );

    return Array.from(

        segmenter.segment(text),

        item => item.segment.trim()

    ).filter(sentence =>

        sentence.length >=

        MATCH_CONFIG.MIN_SENTENCE_LENGTH

    );

}

// ==========================================
// CLASSIFY EVIDENCE
// ==========================================

function classifyEvidence(details) {

    if (details.dateMismatch) {

        return "low-confidence";

    }

    if (

        details.score >=

            MATCH_CONFIG.STRONG_THRESHOLD &&

        details.coverage >= 0.65 &&

        details.numericalConsistency === 1 &&

        !details.negationMismatch

    ) {

        return "strong";

    }

    if (

        details.score >=

            MATCH_CONFIG.PARTIAL_THRESHOLD &&

        details.matchedWords.length >= 2

    ) {

        return "partial";

    }

    return "low-confidence";

}

// ==========================================
// FIND MULTIPLE EVIDENCE CANDIDATES
// ==========================================

function findMultipleEvidence(claim, sourceText) {

    const sentences = extractSentences(sourceText);

    const candidates = [];

    sentences.forEach((sentence, index) => {

        const details = calculateMatchDetails(

            claim,

            sentence

        );

        const matchType = classifyEvidence(details);

        candidates.push({

            evidence: sentence,

            score: details.score,

            coverage: details.coverage,

            similarity: details.similarity,

            matchedWords: details.matchedWords,

            numericalConsistency:
                details.numericalConsistency,

            numericalMismatch:
                details.numericalMismatch,

            dateMismatch:
                details.dateMismatch,

            negationMismatch:
                details.negationMismatch,

            matchType: matchType,

            sentenceIndex: index

        });

    });

    candidates.sort((a, b) =>

        b.score - a.score

    );

    const uniqueCandidates = [];

    const seen = new Set();

    candidates.forEach(candidate => {

        const key = normalizeText(

            candidate.evidence

        );

        if (!seen.has(key)) {

            seen.add(key);

            uniqueCandidates.push(candidate);

        }

    });

    return uniqueCandidates;

}

// ==========================================
// ADJACENT SENTENCE MATCHING
// ==========================================

function findAdjacentEvidence(claim, sourceText) {

    const sentences = extractSentences(sourceText);

    const candidates = [];

    for (let i = 0; i < sentences.length - 1; i++) {

        const first = sentences[i];

        const second = sentences[i + 1];

        const combined = first + " " + second;

        if (combined.length > 1200) {

            continue;

        }

        const details = calculateMatchDetails(

            claim,

            combined

        );

        const matchType = classifyEvidence(details);

        if (matchType === "low-confidence") {

            continue;

        }

        const firstScore = calculateSimilarity(

            claim,

            first

        );

        const secondScore = calculateSimilarity(

            claim,

            second

        );

        // Keep combined passages only when they
        // improve the match meaningfully.

        if (

            details.score >

            Math.max(firstScore, secondScore) + 0.05

        ) {

            candidates.push({

                evidence: combined,

                passages: [first, second],

                score: details.score,

                coverage: details.coverage,

                matchType: matchType,

                matchedWords: details.matchedWords,

                numericalConsistency:
                    details.numericalConsistency,

                numericalMismatch:
                    details.numericalMismatch,

                dateMismatch:
                    details.dateMismatch,

                negationMismatch:
                    details.negationMismatch,

                type: "combined-passage"

            });

        }

    }

    return candidates.sort((a, b) =>

        b.score - a.score

    );

}

// ==========================================
// MAIN EVIDENCE MATCHING FUNCTION
// ==========================================

function findBestEvidence(claim, sourceText) {

    console.log(

        "SourceTrace: Advanced matching started."

    );

    console.log(

        "SourceTrace: Claim:",

        claim

    );

    if (!claim || !sourceText) {

        return {

            found: false,

            evidence: "",

            score: 0,

            matchType: "not-found",

            candidates: []

        };

    }

    const allCandidates = findMultipleEvidence(

        claim,

        sourceText

    );

    const relevantCandidates = allCandidates

        .filter(candidate =>

            candidate.matchType !== "low-confidence"

        )

        .slice(0, MATCH_CONFIG.MAX_CANDIDATES);

    const adjacentCandidates = findAdjacentEvidence(

        claim,

        sourceText

    ).slice(0, MATCH_CONFIG.MAX_CANDIDATES);

    console.log(

        "SourceTrace: Total sentences analysed:",

        allCandidates.length

    );

    console.log(

        "SourceTrace: Relevant candidates:",

        relevantCandidates.length

    );

    console.table(

        allCandidates.slice(0, 5).map(item => ({

            evidence: item.evidence.slice(0, 160),

            score: item.score.toFixed(3),

            coverage:

                (item.coverage * 100).toFixed(1) + "%",

            matchType: item.matchType,

            numericalConsistency:

                item.numericalConsistency.toFixed(2),

            numericalMismatch:

                item.numericalMismatch,

            negationMismatch:

                item.negationMismatch

        }))

    );

    console.log(

        "SourceTrace: Adjacent passage candidates:",

        adjacentCandidates

    );

    // Preserve single-sentence compatibility
    // with the existing highlighter.js.

    const best = relevantCandidates[0];

    if (!best) {

        console.log(

            "SourceTrace: No sufficiently confident " +

            "single-sentence evidence match found."

        );

        return {

            found: false,

            evidence: "",

            score: allCandidates[0]?.score || 0,

            matchType: "not-found",

            candidates: relevantCandidates,

            combinedCandidates: adjacentCandidates

        };

    }

    console.log(

        "SourceTrace: Best evidence:",

        best.evidence

    );

    console.log(

        "SourceTrace: Match score:",

        best.score.toFixed(3)

    );

    console.log(

        "SourceTrace: Match type:",

        best.matchType

    );

    console.log(

        "SourceTrace: Claim coverage:",

        (best.coverage * 100).toFixed(1) + "%"

    );

    console.log(

        "SourceTrace: Matched keywords:",

        best.matchedWords

    );

    return {

        // Existing highlighter compatibility

        found: true,

        evidence: best.evidence,

        score: best.score,

        // Additional matching information

        matchType: best.matchType,

        coverage: best.coverage,

        similarity: best.similarity,

        matchedWords: best.matchedWords,

        numericalConsistency:
            best.numericalConsistency,

        numericalMismatch:
            best.numericalMismatch,

        negationMismatch:
            best.negationMismatch,

        candidates: relevantCandidates,

        combinedCandidates: adjacentCandidates

    };

}

// ==========================================
// INITIALIZATION
// ==========================================

console.log(

    "SourceTrace: Advanced Matching Engine 5.0 loaded."

);
