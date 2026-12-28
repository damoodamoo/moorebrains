# KS2 (Year 6) SATs past papers: English and Maths

These are every KS2 English and maths paper on satspapers.org.uk (KS2 Year 6 page, `Page.aspx?TId=5`), with their mark schemes. They were downloaded on 2026-12-28. Use them to:

1. **Play through a real past paper.** Each year has the question paper, the teacher's administration script (timings and what to read aloud) and the mark scheme.
2. **Generate new papers that look like the real ones.** The mark schemes list each question's content-domain code and tally coverage per paper. Together with 10 years of real questions, that is enough to build realistic mock papers.

The papers are Crown copyright (Standards and Testing Agency) and are for private, at-home practice only. Don't republish them.

## Layout

```
sats-papers/
  README.md            ← this file
  index.json           ← machine-readable: subject → year → role → [{pdf, text}]
  spelling_words.json  ← all 200 official spelling-test words + their context sentences (2016–2026)
  current/             ← CURRENT FORMAT (2016 → 2026). Use these.
    english/<year>/*.pdf
    maths/<year>/*.pdf
  legacy-pre2016/      ← old level-based tests (1999 → 2015), different format. Background only.
    english/<year>/  maths/<year>/
  text/                ← plain-text extraction of every PDF, same paths with .txt
    current/...  legacy-pre2016/...
```

The years in `current/` are 2016-sample, 2016, 2017, 2018, 2019, 2022, 2023, 2024, 2025 and 2026. There were no tests in 2020 or 2021 because of Covid.

### Reading the files

- **Start with `text/`.** It is quicker to read and to search. Each file marks page breaks with `===== PAGE n =====`. Text is laid out roughly as it appears on the page.
- **Diagrams, pictures, grids and tables** (most of the maths reasoning questions, and some reading and GPS questions) don't come through in text. When you need what the page looks like, open the PDF, one page at a time.
- Some PDFs were scans with no text layer. Their text files were OCR'd with macOS Vision and their page markers say `(OCR)`. The OCR is accurate for prose, but check the numbers in tables. These are: 2023 English GPS spelling paper, its script and its mark scheme; the 2019 scaled-score tables; and many legacy threshold sheets and mental-maths sheets.

### index.json roles

| Subject | Role keys |
|---|---|
| english | `gps_paper1_questions`, `gps_paper1_admin`, `gps_paper2_spelling` (pupil sheet with gapped sentences), `gps_paper2_spelling_admin_script` (**the words and sentences to read aloud**), `gps_mark_scheme`, `reading_booklet` (the 3 texts), `reading_answer_booklet` (the questions), `reading_admin`, `reading_mark_scheme`, `scaled_scores`, `copyright` |
| maths | `paper1_arithmetic`, `paper2_reasoning`, `paper3_reasoning`, `paperN_*_admin`, `mark_scheme`, `scaled_scores`, `framework` (2016 and sample only), `copyright` |

## Test format (current, 2016 onwards)

These figures come from the 2025 administration guides and mark schemes.

| Paper | Marks | Time | Notes |
|---|---|---|---|
| English GPS Paper 1: questions | 50 | 45 min | About 50 short grammar and punctuation items (tick, circle, insert punctuation, rewrite). Each is 1 mark. |
| English GPS Paper 2: spelling | 20 | about 15 min (untimed) | Teacher reads: "Spelling N: The word is X." → sentence → "The word is X." Pupil fills the gap in the printed sentence. At least 12 s gap between words. |
| English reading | 50 | 60 min (reading + answering) | 3 texts of rising difficulty in the reading booklet; the questions are in the answer booklet. Items are worth 1–3 marks. |
| Maths Paper 1: arithmetic | 40 | 30 min | Calculation only; no context. Long multiplication and long division are worth 2 marks (1 for a correct formal method). |
| Maths Paper 2: reasoning | 35 | 40 min | Problems in context. |
| Maths Paper 3: reasoning | 35 | 40 min | Problems in context. |

No calculators are allowed in any paper. To turn raw marks into a scaled score, use that year's `scaled_scores` file; 100 is the expected standard and 110 or more is "greater depth". Each subject's scaled-score PDF covers every subject that year.

## Generating representative new papers

- **Maths:** each question in a 2025 or later paper has its national-curriculum code in the page header, for example `3G4b Nearly_right`, `4N2b`, `6R4` or `5M9b`. The code is year + strand (N number, C calculation, F fractions, R ratio, A algebra, M measurement, G geometry, P position, S statistics) + objective. Mark schemes from 2018 onwards also list the reference for each question. `current/maths/2016/2016_KS2_Mathematics_framework_PDFA_V2.pdf` is the official test framework, with the content domain and the cognitive-demand model.
- **English reading:** each mark scheme starts with a "Content domain coverage" table, and every question is tagged 2a–2h. In 2025 the split was: 2a word meaning 8, 2b retrieval 16, 2c summarising 4, 2d inference 20, 2e prediction 2, 2f text structure 2, 2g language choice 3, 2h comparison 3. Reading mark schemes also list acceptable and unacceptable answers. Copy their style when generating answer keys.
- **English GPS:** the mark schemes tag each question with a G-code (grammar, punctuation, vocabulary) and give the accepted answers. Spelling words come from the Y3/4 and Y5/6 statutory lists and the KS2 spelling patterns. `spelling_words.json` shows the real difficulty curve: word 1 is easy and word 20 is hard.
- **Model new papers on `current/` (2016+) only.** The legacy papers used old curriculum levels, a mental-maths audio test and writing tasks. They aren't representative of today's SATs, but they are a large pool of extra questions and texts for practice.

## Known gaps and quirks

- **2017** has no scaled-score tables; the site's link returns 404.
- **2025 and 2026** have no scaled-score tables. For 2026, the site's "Scaled" link points at the copyright PDF.
- **2019** GPS Paper 1 administration guide: the site links the 2018 guide, `2018_ks2_English_GPS_Administering_Paper1_questions.pdf`. Its wording is identical apart from dates.
- The large-print, braille and modified (MLP) versions and the legacy mental-maths MP3 audio files were deliberately not downloaded.
