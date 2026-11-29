# JanSeva — 2:40 YouTube Demo Script (Max 3 Minutes)

Keep video **Public or Unlisted** on YouTube, under **2:50** so YouTube never rounds past 3:00. Record with system audio enabled so judges hear the live neural regional TTS voice switch!

---

### 0:00 – 0:25 | Hook & Production Website Overview (`English`)
* **Visual:** Show `http://localhost:3000` (started via `docker compose up --build` or `uvicorn app.main:app --port 3000`). Pan across the 2-tier civic header (`Citizen Helpline 1800-425-0108`, 5-language selector, custom `JanSeva` civic emblem, working nav links `Assistant / Notice Check / Action Plan / Schemes / Contact`) and scroll briefly to the dark Contact Footer & Schemes Directory.
* **Narration:** *"Discovering a government welfare scheme doesn't guarantee receiving it. Millions of farmers and families get rejected over Patta survey mismatches or missing certificates. This is JanSeva—a multilingual, voice-first civic recovery portal built for Tamil Nadu."*

### 0:25 – 1:10 | Multilingual Voice Intake, Spoken Numbers & Ambiguity Guard (`தமிழ்` / `Tanglish`)
* **Visual:** Click **`தமிழ்`** in the top utility bar — watch the **entire webpage AND pre-warmed neural voice audio** switch instantly to Tamil (`< 5 ms`).
* Click the **Income Clarification (`₹8,000`)** quick scenario (or speak via Microphone / Wispr Flow: *"என் வருமானம் எட்டாயிரம், ரெண்டு ஏக்கர் நிலம் உள்ளது"*).
* Highlight Step 2 showing the ambiguous-unit safeguard: JanSeva refuses to guess and asks aloud in Tamil whether ₹8,000 is monthly or yearly (`"மாதம் ரூ. 8,000"` → confirms `₹96,000 / year`). Also briefly click **`తెలుగు`** or **`हिन्दी`** to show instant full-page + native voice playback.
* **Narration:** *"JanSeva understands spoken number words across Tamil, Tanglish, Telugu, Hindi, and English, never silently guesses ambiguous income units, and speaks back naturally in each citizen's own language."*

### 1:10 – 1:45 | Multi-Notice Rejection Diagnostic & Draft Appeal (`Notice Check`)
* **Visual:** Switch back to **`English`** or stay in **`தமிழ்`**, jump to **`Notice Check`**, pick **"Agriculture Subsidy Rejection Notice — Patta/Chitta Survey Mismatch"** from the 3 notice scenarios (mentioning Salem & Thanjavur unknown-hold escalation too), and click **`Load Notice`**.
* Point out the highlighted Survey conflict (`Survey No. 42/3B vs. 42/3A`), the **Copy Request Letter** button for the VAO draft, and the 3 scheme status badges updating live.
* **Narration:** *"Citizens can inspect synthetic rejection notices or upload files safely as untrusted data—pinpointing exact survey mismatches, generating a VAO appeal draft, or escalating unmapped holds without inventing remedies."*

### 1:45 – 2:25 | Minimum-Step Consolidation & Printable Slip (`Action Plan`)
* **Visual:** Scroll to **Step 3 (`Action Plan`)** showing overlapping scheme requirements merged into distinct minimum steps. Click **"See how 1 document unlocks multiple schemes"** to expand the interactive **Welfare Dependency Graph**, tap a document node, mark items **`I Got This`** to reach `100%` on the **Checklist Progress** ring *(pointing out the completeness vs. official approval disclaimer)*.
* Click **`Confirm Everything Is Correct`**, then download the **`Download Printable Slip (PDF)`** (and mention **`Print Action Sheet`** + JSON packet export).
* **Narration:** *"Our exact AND/OR dependency solver eliminates duplicate paperwork across schemes, pairs with an interactive dependency map, and outputs a printable A4 Action Slip after explicit version-bound confirmation."*

### 2:25 – 2:40 | Closing & Engineering Proof
* **Visual:** Quick terminal overlay showing `pytest -v backend/tests` (**`12 passed`**) and `/api/benchmark` (`ABC: 5→2`, `TN: 7→3`).
* **Narration:** *"One voice, zero guesswork, fewer administrative dead-ends. Thank you!"*
