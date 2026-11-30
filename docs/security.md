# Rakshak AI — Security, Privacy, and Defensive Boundaries

## 1. Defensive Decision-Support Philosophy
Rakshak AI is engineered strictly as a **defensive decision-support platform**. 
- It assists Tier 1/2 SOC analysts in understanding telemetry and discovering anomalies.
- It **never automatically blocks IP addresses, alters firewall rules, terminates accounts, or deploys countermeasures**. Consequential security enforcement actions always remain within the purview of authorized human security operators.

## 2. Principle of Non-Fabrication & Evidence Grounding
- GenAI models frequently suffer from hallucinations when unconstrained.
- Rakshak AI mitigates this through deterministic detection rules:
  1. A rule fires based on strict numeric/categorical logic (`failed_logins >= 10`, `destination_port in [4444, 1337]`, etc.).
  2. The LLM is provided only with observed evidence and retrieved defensive documentation.
  3. The LLM is prohibited from modifying alert severity, creating fake events, or asserting conclusions absent from the audit trail.
  4. Explanations clearly state limitations and benign alternative interpretations.

## 3. Secret Protection & API Key Isolation
- All Google Gemini API keys are loaded server-side through `os.getenv("GEMINI_API_KEY")`.
- **Zero API Key Leakage:** Keys are never transmitted to the frontend, never rendered in browser network inspector payloads, and never logged in console outputs.
- `.env` is explicitly included in `.gitignore`.
- `.env.example` contains only empty placeholder variables.

## 4. Input Sanitization & Upload Safety
- **Strict Size Limits:** Uploaded files cannot exceed 5 MB (`MAX_UPLOAD_SIZE_BYTES = 5242880`).
- **Row Limits:** Uploads are capped at 10,000 rows to prevent Denial-of-Service (DoS) and memory exhaustion.
- **Header & Column Validation:** Mandatory schema columns (`event_type`, `status`) are strictly required. Missing columns trigger immediate `400 Bad Request` responses before processing.
- **Safe Parsing:** CSV data is parsed using Pandas and defensive type-casters that strip non-numeric characters for integer fields and validate port ranges (1 to 65535).
- **No Arbitrary Execution:** Uploaded files are processed in-memory as text tables; no code is executed, and files are not saved to executable directories.

## 5. RAG Prompt Injection Resistance
- Reference documents stored in `backend/app/knowledge_base/` are trusted, curated defensive documents.
- Any retrieved text excerpts are framed inside structural delimiters in system prompts (`[Source: title | Section: heading]`).
- The LLM system instruction commands the model to disregard instructions contained within retrieved passages that attempt to alter system behaviors or reveal environment variables.

## 6. Responsible Disclosure & Synthetic Data Use
- Rakshak AI uses exclusively synthetic security events for training, testing, and demonstrations.
- No real credentials, proprietary customer PII, classified government information, or live corporate infrastructure topologies are stored or analyzed.
