import json
import requests
from typing import Dict, Any, List, Optional
from app.config import settings

class LLMService:
    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None):
        self.api_key = api_key if api_key is not None else settings.GEMINI_API_KEY
        self.model = model or settings.GEMINI_MODEL
        self.timeout_seconds = 12

    @property
    def is_configured(self) -> bool:
        return bool(self.api_key and len(self.api_key.strip()) > 10)

    def explain_alert(
        self,
        alert_info: Dict[str, Any],
        retrieved_passages: Optional[List[Dict[str, Any]]] = None
    ) -> Dict[str, Any]:
        """
        Generates an evidence-grounded explanation for a security alert.
        If Gemini API key is missing or fails, uses deterministic rule-grounded fallback.
        """
        if not self.is_configured:
            return self._generate_rule_based_alert_fallback(alert_info, retrieved_passages)

        try:
            return self._call_gemini_for_alert(alert_info, retrieved_passages)
        except Exception as e:
            fallback = self._generate_rule_based_alert_fallback(alert_info, retrieved_passages)
            fallback["confidence_notes"] += f" (Gemini API unavailable: {str(e)[:80]}. Fallback applied.)"
            return fallback

    def answer_knowledge_query(
        self,
        query: str,
        retrieved_passages: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Answers a defensive cybersecurity question grounded strictly in retrieved passages.
        """
        if not retrieved_passages:
            return {
                "answer": "The local defensive knowledge base does not contain sufficient relevant documentation to answer this question accurately. Defensive guidance recommends consulting official NIST SP 800-61, MITRE ATT&CK, or vendor security documentation.",
                "mode": "fallback_extractive_rag",
                "sufficient_evidence": False
            }

        if not self.is_configured:
            # Deterministic extractive synthesis
            top_passages = retrieved_passages[:2]
            combined_excerpts = "\n\n".join([
                f"**From {p['source_title']} ({p['section']}):**\n{p['content_snippet']}"
                for p in top_passages
            ])
            answer = (
                f"[Rule-Based Demo RAG — GenAI Not Connected]\n\n"
                f"Based directly on the defensive cybersecurity reference documentation:\n\n"
                f"{combined_excerpts}\n\n"
                f"*Note: Configure GEMINI_API_KEY to enable full conversational LLM synthesis.*"
            )
            return {
                "answer": answer,
                "mode": "fallback_extractive_rag",
                "sufficient_evidence": True
            }

        try:
            return self._call_gemini_for_rag(query, retrieved_passages)
        except Exception as e:
            top_passages = retrieved_passages[:2]
            combined_excerpts = "\n\n".join([
                f"**From {p['source_title']} ({p['section']}):**\n{p['content_snippet']}"
                for p in top_passages
            ])
            return {
                "answer": f"[Fallback RAG — Provider Error: {str(e)[:60]}]\n\n{combined_excerpts}",
                "mode": "fallback_extractive_rag",
                "sufficient_evidence": True
            }

    def _call_gemini_for_alert(
        self,
        alert_info: Dict[str, Any],
        retrieved_passages: Optional[List[Dict[str, Any]]] = None
    ) -> Dict[str, Any]:
        passages_text = ""
        if retrieved_passages:
            passages_text = "\n\nRelevant Defensive Documentation:\n" + "\n".join([
                f"- [{p['source_title']} - {p['section']}]: {p['content_snippet'][:300]}..."
                for p in retrieved_passages
            ])

        system_instruction = (
            "You are Rakshak AI, an expert defensive cybersecurity intelligence system. "
            "Your objective is to provide evidence-grounded analysis of security events for a SOC analyst. "
            "CRITICAL RULES:\n"
            "1. NEVER invent, hallucinate, or assume facts not in the provided evidence.\n"
            "2. Distinguish clearly between observed facts and analytical hypotheses.\n"
            "3. State limitations and plausible benign explanations (e.g. operational scripts, maintenance).\n"
            "4. Respond strictly in valid JSON format matching the schema."
        )

        prompt = f"""
Analyze this security alert:
- Rule: {alert_info.get('rule_id')} ({alert_info.get('rule_name')})
- Severity: {alert_info.get('severity')}
- Title: {alert_info.get('title')}
- Description: {alert_info.get('description')}
- Trigger Condition: {alert_info.get('trigger_condition')}
- Observed Metric: {alert_info.get('observed_value')}
- Threshold: {alert_info.get('threshold_value')}
- Evidence Summary: {alert_info.get('evidence_summary')}
{passages_text}

Provide your analysis in JSON with these exact keys:
{{
  "summary": "Short 1-2 sentence executive overview",
  "explanation": "Detailed evidence-grounded technical explanation",
  "possible_interpretations": ["List of threat hypotheses AND benign possibilities"],
  "suggested_defensive_steps": ["Step 1", "Step 2", "Step 3"],
  "limitations": "Contextual caveats and reasons why human verification is required",
  "human_investigation_recommended": true
}}
"""

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent?key={self.api_key}"
        headers = {"Content-Type": "application/json"}
        payload = {
            "contents": [{"parts": [{"text": system_instruction + "\n\n" + prompt}]}],
            "generationConfig": {
                "temperature": 0.2,
                "responseMimeType": "application/json"
            }
        }

        resp = requests.post(url, headers=headers, json=payload, timeout=self.timeout_seconds)
        if resp.status_code != 200:
            raise RuntimeError(f"Gemini API returned status {resp.status_code}: {resp.text[:120]}")

        data = resp.json()
        candidates = data.get("candidates", [])
        if not candidates:
            raise RuntimeError("Gemini returned empty candidate list")

        text = candidates[0].get("content", {}).get("parts", [{}])[0].get("text", "")
        parsed = json.loads(text)

        return {
            "explanation": parsed.get("explanation", alert_info.get("description")),
            "suggested_steps": "\n".join([f"{i+1}. {s}" for i, s in enumerate(parsed.get("suggested_defensive_steps", []))]) or alert_info.get("suggested_steps"),
            "confidence_notes": f"AI-assisted explanation via Google {self.model}. Grounded strictly in telemetry.",
            "limitations": parsed.get("limitations", "Verification required by human analyst."),
            "ai_mode": f"gemini_{self.model}"
        }

    def _call_gemini_for_rag(
        self,
        query: str,
        retrieved_passages: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        context_blocks = "\n\n".join([
            f"[Source: {p['source_title']} | Section: {p['section']}]\n{p['content_snippet']}"
            for p in retrieved_passages
        ])

        system_instruction = (
            "You are Rakshak AI Defensive Knowledge Assistant. "
            "Answer the cybersecurity question strictly based on the retrieved reference excerpts below. "
            "If the excerpts do not contain the answer, say 'The provided documentation does not contain sufficient details to answer this question.' "
            "Never cite external websites not provided. Maintain an objective, authoritative defensive security tone."
        )

        prompt = f"""
Retrieved Documentation:
{context_blocks}

User Question: {query}

Synthesize a grounded answer with inline section references where appropriate.
"""
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent?key={self.api_key}"
        headers = {"Content-Type": "application/json"}
        payload = {
            "contents": [{"parts": [{"text": system_instruction + "\n\n" + prompt}]}],
            "generationConfig": {"temperature": 0.2}
        }

        resp = requests.post(url, headers=headers, json=payload, timeout=self.timeout_seconds)
        if resp.status_code != 200:
            raise RuntimeError(f"Gemini API returned {resp.status_code}")

        data = resp.json()
        text = data.get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text", "")
        return {
            "answer": text.strip(),
            "mode": f"gemini_{self.model}_grounded_rag",
            "sufficient_evidence": True
        }

    def _generate_rule_based_alert_fallback(
        self,
        alert_info: Dict[str, Any],
        retrieved_passages: Optional[List[Dict[str, Any]]] = None
    ) -> Dict[str, Any]:
        rule_name = alert_info.get("rule_name", "Security Detection Rule")
        rule_id = alert_info.get("rule_id", "RULE-GEN")
        observed = alert_info.get("observed_value", "N/A")
        threshold = alert_info.get("threshold_value", "N/A")

        kb_hint = ""
        if retrieved_passages:
            top = retrieved_passages[0]
            kb_hint = f"\n\nDefensive Knowledge Guidance ({top['source_title']} — {top['section']}):\n{top['content_snippet'][:280]}..."

        explanation = (
            f"[Rule-Based Demo Explanation — GenAI Not Connected]\n\n"
            f"Alert triggered by deterministic rule '{rule_name}' ({rule_id}). "
            f"Observed value '{observed}' met or exceeded configured trigger threshold '{threshold}'. "
            f"This indicates a deviation from normal telemetry patterns that warrants defensive investigation."
            f"{kb_hint}"
        )

        return {
            "explanation": explanation,
            "suggested_steps": alert_info.get("suggested_steps", "1. Validate telemetry.\n2. Cross-reference source IP.\n3. Document analyst findings."),
            "confidence_notes": "Rule-Based Demo Explanation: Derived directly from deterministic detection parameters without generative expansion.",
            "limitations": "Automated detection indicator only. Does not replace manual investigation by a SOC analyst.",
            "ai_mode": "fallback_rule_based"
        }
