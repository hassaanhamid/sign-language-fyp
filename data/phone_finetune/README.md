# Phone finetune videos (private)

Put **your own** short `.mp4` / `.mov` clips here for Path-A training only.

```text
data/phone_finetune/<gloss>/001.mp4
data/phone_finetune/<gloss>/002.mp4
```

- Gloss folder names must match vocabulary words (`yellow`, `candy`, …).
- These files are **gitignored** — they will not be pushed to GitHub.
- They are used by `python scripts/extract_phone_clips.py` → merges into `X_data.npy` / `y_data.npy`.
- They are **never** used for Text→Sign GIFs. GIFs come only from WLASL via `extract_wlasl_gifs.py`.
- Re-runs skip already-processed clips via `_extracted_receipt.json` (gitignored).
