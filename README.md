# SourceTrace

### Atomic Source Citation and Evidence Traceability for AI-Generated Answers

## Project Overview

SourceTrace is a Chrome extension designed to improve
evidence traceability in AI-generated responses through
automated claim extraction, contextual evidence matching
and precise source highlighting.

## Problem Statement

AI-generated answers often provide citations to complete
information sources rather than the exact passages
supporting individual claims. This increases the manual
effort required for information verification.

## Key Features

- Automated AI-generated claim extraction
- Citation URL identification
- Source webpage content extraction
- Rule-based and semantic evidence matching
- Automated evidence highlighting
- Navigation to relevant source passages
- Locally bundled semantic model resources

## System Workflow

Google AI Overview
        ↓
Claim and Citation Extraction
        ↓
Source Content Extraction
        ↓
Evidence Matching and Ranking
        ↓
Evidence Highlighting
        ↓
User Verification

## Technology Stack

- HTML, CSS and JavaScript
- Chrome Extension Manifest V3
- Chrome Extension APIs
- DOM Manipulation
- Natural Language Processing
- Transformers.js
- ONNX Runtime and WebAssembly
- MiniLM-L6-v2 Semantic Model

## Installation

1. Download or clone this repository.
2. Extract the downloaded ZIP file, if applicable.
3. Open Google Chrome.
4. Navigate to chrome://extensions/.
5. Enable Developer Mode.
6. Click Load unpacked.
7. Select the folder containing manifest.json.
8. Ensure the SourceTrace extension is enabled.

## How to Use

1. Perform a Google search that generates an AI Overview.
2. Click a source citation within the generated response.
3. SourceTrace analyses the associated source webpage.
4. Relevant evidence is highlighted when a suitable
   match is identified.

## Prototype Testing

### Version 4 - Initial Testing

| Result | Cases |
|---|---:|
| Pass | 5 |
| Partial | 4 |
| Fail | 6 |
| Total | 15 |

### Version 5 - Selected Retest Comparison

| Result | Version 4 | Version 5 |
|---|---:|---:|
| Pass | 1 | 4 |
| Partial | 0 | 2 |
| Fail | 6 | 1 |

The refined prototype demonstrated improved evidence
identification across seven selected test cases.

These results represent preliminary prototype testing,
not overall system accuracy.

## Current Limitations

- Currently focused on Google AI Overview.
- Matching performance varies across webpage structures.
- Complex claims may require multiple supporting sources.
- Semantic relevance does not guarantee factual correctness.
- PDF and video evidence localisation are not yet supported.

## Future Enhancements

- Advanced atomic claim decomposition
- Multi-source evidence mapping
- Improved contextual matching
- PDF and video timestamp referencing
- Cross-platform AI integration
- Performance optimisation

## Project Status

Working prototype developed and available for review
and further validation.

## Developer

Spoorthi P Bendre
Assistant Program Mentor | InUnity
