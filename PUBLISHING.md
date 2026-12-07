# Publishing to GitHub and Hugging Face Spaces

One repository serves both. GitHub holds the source, tests and CI. The Hugging Face Space runs the playground
in a container (`Dockerfile`, port 7860). The GitHub `README.md` has no YAML header. `scripts/build_space.py`
adds the Space header (`spaces/README.header.yml`) to the copy it uploads.

Replace `ORG`, `HF_USER` and the repo names below with your own, e.g. `nasscom/agentic-governance`.

## Before you publish

- Confirm the licence (`LICENSE` is an MIT placeholder; NASSCOM to decide) and the policy notice (`POLICY_NOTICE.md`).
- Run the tests: `pip install -e ".[dev,pdf,playground]" && pytest -q`.
- Never commit keys. `.env` is git-ignored.
- **A public Space should not hold your paid LLM key.** Anyone could use it, and their text would go to that provider.
  The container sets `AG_HOSTED=1`, so the hosted app offers only the offline provider (`none`). Only set `AG_ALLOW_LLM=1`
  and add a key as a Space **secret** on a **private** Space, or on one that only your organisation can reach.

## A. GitHub

### A1. With the GitHub CLI (`gh`)

```bash
cd agentic-governance-py
git init -b main
git add .
git commit -m "agentic-governance 0.3.0: two-page report, scoring note, GC/CF panels"
gh auth login                                   # once
gh repo create ORG/agentic-governance --public --source=. --remote=origin --push
# or --private; for a personal account use HF_USER-style owner names
```

Later changes: `git add -A && git commit -m "..." && git push`.

### A2. With the GitHub website

1. Go to https://github.com/new. Choose the owner (e.g. the NASSCOM organisation) and name it `agentic-governance`.
   Do **not** add a README, .gitignore or licence; the repo already has them. Click **Create repository**.
2. Push from your machine:
   ```bash
   cd agentic-governance-py
   git init -b main && git add . && git commit -m "Initial commit"
   git remote add origin https://github.com/ORG/agentic-governance.git
   git push -u origin main
   ```
   If you prefer no command line, use **uploading an existing file** on the empty repo page and drag in the unzipped folder
   (keep the `.github`, `.streamlit` and `spaces` folders, which may be hidden on your machine).
3. Under **Actions**, check that the **CI** workflow passes.

## B. Hugging Face Spaces

Create a Hugging Face token at https://huggingface.co/settings/tokens. A fine-grained token with **write** access to the
Space is best.

### B1. With the Hugging Face website

1. Go to https://huggingface.co/new-space. Set the owner and name (`agentic-governance`) and a licence, choose the
   **Docker** SDK with a **Blank** template, pick the free CPU hardware, and set it to public or private. Click **Create Space**.
2. Build the upload folder: `python scripts/build_space.py` (it writes `build/space/`).
3. In the Space, go to **Files** > **Add file** > **Upload files**. Drag in everything inside `build/space/`, including
   `.streamlit` and `.dockerignore`, then commit. The Space builds the container, which takes about 2–4 minutes,
   and then shows the app.

### B2. With `git push` and a token

```bash
python scripts/build_space.py                      # creates build/space with the YAML header README
cd build/space
git init -b main && git add . && git commit -m "Deploy agentic-governance"
git remote add space https://HF_USER:$HF_TOKEN@huggingface.co/spaces/HF_USER/agentic-governance
git push --force space main                        # the Space must exist (B1 step 1, or B3)
```

Spaces reject plain-git binary files, so `build_space.py` leaves out `*.pdf` and `*.png`. Remove the token from the remote
afterwards with `git remote set-url space https://huggingface.co/spaces/HF_USER/agentic-governance`.

### B3. With the `huggingface_hub` CLI

```bash
pip install -U huggingface_hub                    # provides the `hf` command (checked with huggingface_hub 2.4)
hf auth login                                      # paste the write token
hf repos create HF_USER/agentic-governance --repo-type space --space-sdk docker --exist-ok    # once
python scripts/build_space.py
hf upload HF_USER/agentic-governance build/space . --repo-type space --commit-message "Deploy"
```

Older versions of huggingface_hub use `huggingface-cli login`, `huggingface-cli repo create ... --type space --space_sdk docker`
and `huggingface-cli upload ... --repo-type=space`. If a flag is rejected, run `hf --help`. The Python call below does the same:
`HfApi().upload_folder(folder_path="build/space", repo_id="HF_USER/agentic-governance", repo_type="space")`.

## C. Automatic sync from GitHub to the Space

`.github/workflows/sync-to-hf.yml` runs the tests on every push to `main`. If they pass, it builds `build/space`
and uploads it to the Space.

1. Create the Space once (B1 step 1 or B3).
2. In GitHub, open **Settings** > **Secrets and variables** > **Actions**:
   - **Secrets** > New repository secret: `HF_TOKEN` = your Hugging Face write token.
   - **Variables** > New repository variable: `HF_SPACE` = `HF_USER/agentic-governance`.
3. Push to `main`, or run the workflow by hand from **Actions** > **Sync to Hugging Face Space** > **Run workflow**.

The workflow is skipped while `HF_SPACE` is unset, so forks do not try to deploy.

## Space settings

- **Variables and secrets** (Space > Settings): leave them empty for the public offline app. On a private Space you may set
  `AG_ALLOW_LLM=1` and add `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` or `GEMINI_API_KEY` as **secrets**, never as variables.
  Turning confidential mode off in the sidebar then sends text to that provider under its terms.
- **Nothing is persisted.** The app keeps inputs in session memory only and writes no files. Do not attach persistent
  storage to the Space. Streamlit usage statistics are off (`.streamlit/config.toml` and the Dockerfile).
- **Run the container locally:** `docker build -t agentic-gov . && docker run --rm -p 7860:7860 agentic-gov`,
  then open http://localhost:7860.
