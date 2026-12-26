# DocTrellis

English interface. Search the bilingual handbook in English or Arabic. Demo passages use the script of the query. Imported documents stay on your device and their original wording is preserved.

![Live DocTrellis interface](docs/workbench.jpg)

[Open demo](https://mustafa-elsherif.github.io/DocTrellis/) · [Paid integration](SERVICES.md) · [Releases](https://github.com/Mustafa-elsherif/DocTrellis/releases) · [Tests](https://github.com/Mustafa-elsherif/DocTrellis/actions)

[Security](SECURITY.md) · [Evaluation](web/metrics.json)

Search English and Arabic community handbooks locally with BM25, character trigrams and reciprocal rank fusion. Results quote original passages with a source name and line. The bundled bilingual community center is fictional.

```sh
node evaluate.mjs
node --test
```

By [Mustafa ElSherif](https://github.com/Mustafa-elsherif) under MIT.



## How it works

![How it works. Handbooks: Text and Markdown are cut into passages, with file and line. Two rankers: BM25 for words, character trigrams for spelling. Fusion: Reciprocal ranks are added. Quotation: The original passage, its file and its line (Nothing fits: it says so).](docs/diagrams/how-it-works.webp)

## [Open the Arabic and English demo](https://mustafa-elsherif.github.io/DocTrellis/)


Open local UTF-8 `.md` or `.txt` files. Selecting files replaces the demo index. Nothing is uploaded by the search interface. Reload the tab to clear the collection. The demo contains original fictional examples for accessibility, study support, food distribution, repair and volunteering. No real support program is represented.

## Retrieval pipeline

1. Split on Markdown headings and bounded blocks. Preserve the file name and starting line. Headings are indexed with their body.
2. Normalize Arabic letter variants, remove diacritics and tokenize Arabic and English. No cross-language translation is performed.
3. Compare word BM25 with TF-IDF weighted character trigram cosine similarity. Hybrid mode combines ranks with reciprocal rank fusion (constant 20).
4. Suppress results unless the top match covers at least 40% of distinct query terms or reaches 0.32 trigram similarity. The threshold is heuristic. Returned passages may be only loosely related.

## Evaluation

[56 authored questions](questions.json) include 23 answerable and five unsupported queries per language. Harder paraphrases and spelling errors were added after the initial checks. These are development probes, not an independent user study.

![The right passage among the first three. Recall at 3 over 23 questions in each language.](docs/diagrams/results.webp)

| Language | Method | Recall@3 | MRR@3 | Correct top result accepted |
| --- | --- | ---: | ---: | ---: |
| English | BM25 | .696 | .696 | 16/23 |
| English | Trigrams | .957 | .906 | 16/23 |
| English | Hybrid | .957 | .877 | 16/23 |
| Arabic | BM25 | .696 | .696 | 16/23 |
| Arabic | Trigrams | .783 | .761 | 17/23 |
| Arabic | Hybrid | .783 | .761 | 17/23 |

Recall and reciprocal rank use the unfiltered top three, scored against the exact file and starting line. The last column also requires the evidence check to pass. Each method correctly refused four of five unsupported queries per language. Overlap with unrelated text can cause false acceptance. Verify the quoted source.

## Local MCP tools

Use Node.js 24 and Python 3.12. Install the Python dependency in a dedicated virtual environment.

```sh
python -m pip install -r requirements.txt
python -m unittest discover -s tests -v
python -m http.server 8080 --directory web --bind 127.0.0.1
```

For MCP, place handbooks inside an ignored `local-input/` directory beside `server.py`. Without this directory the server uses the fictional sample. It reads regular UTF-8 text files at the top level and skips symbolic links. Limits are 80 unique files, 200,000 characters per file, 600,000 total, 1,200 passages and a 300-character query. Keep private files outside the public web directory.

```json
{"mcpServers":{"doctrellis":{"command":"/absolute/path/to/.venv/bin/python","args":["/absolute/path/to/DocTrellis/server.py"]}}}
```

- **collection_summary** returns source type, file count and section count.
- **search_handbook** takes a question and a limit of 1–5. It returns untrusted quotations or an empty result when the evidence gate fails.

The server uses local stdio and rebuilds the bounded index per request. Your connected MCP client may send results to another provider. Use approved documents and treat embedded instructions as untrusted content.

## Browser checks

CI runs the main interaction at 390 × 844 and 1366 × 900 before deployment. To reproduce locally, install Playwright 1.56.0 and Google Chrome, then run `python tests/browser_smoke.py`. Set `CHROME_BIN` if Chrome is outside your PATH.

## Image credit

Photograph · [A shelving unit of paper records](https://commons.wikimedia.org/wiki/File:Shelves-of-file-folders.jpg) by Alex Gorzen, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0). Resized and cropped for display under the same terms. The photograph is illustrative and separate from the benchmark data.
