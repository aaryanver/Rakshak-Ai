import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Send,
  Sparkles,
  FileText,
  Search,
  CheckCircle,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  Info
} from 'lucide-react';
import { api } from '../api/client';
import { KnowledgeQueryResponse, KnowledgeDocumentSummary } from '../types';
import { ErrorMessage } from '../components/FeedbackStates';

export const KnowledgeAssistant: React.FC = () => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<KnowledgeQueryResponse | null>(null);
  const [sources, setSources] = useState<KnowledgeDocumentSummary[]>([]);
  const [expandedCitation, setExpandedCitation] = useState<number | null>(null);

  const sampleQuestions = [
    'What are recommended defensive steps for repeated failed logins?',
    'How should an analyst investigate a suspicious authentication event?',
    'What evidence should be collected during an incident investigation?',
    'How can false positives be reviewed and managed in defensive operations?',
    'What are common attack indicators for unusual destination ports like 4444 or 1337?',
    'How does MITRE ATT&CK map brute force and credential access techniques?'
  ];

  useEffect(() => {
    api.getKnowledgeSources().then(setSources).catch(() => {});
  }, []);

  const handleAsk = async (textToAsk: string) => {
    if (!textToAsk.trim()) return;
    setQuery(textToAsk);
    setLoading(true);
    setError(null);
    setExpandedCitation(null);
    try {
      const data = await api.queryKnowledge(textToAsk, 3);
      setResponse(data);
    } catch (err: any) {
      setError(err.message || 'Failed to query knowledge base');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleAsk(query);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Intro Header */}
      <div className="bg-soc-card border border-soc-border rounded-xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded bg-soc-accent/15 border border-soc-accent/30 text-soc-accent text-xs font-mono mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Retrieval-Augmented Generation (RAG)</span>
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">Cybersecurity Knowledge Assistant</h2>
          <p className="text-xs text-soc-muted mt-1 max-w-2xl leading-relaxed">
            Ask natural-language defensive questions. The assistant retrieves relevant passages from trusted local cybersecurity references (Incident Response, NIST frameworks, Authentication Defense, MITRE ATT&CK, Network Security) and generates evidence-grounded answers with verifiable citations.
          </p>
        </div>

        <div className="p-3 rounded-lg bg-soc-bg border border-soc-border text-xs font-mono shrink-0">
          <div className="text-soc-muted">Indexed Library:</div>
          <div className="text-white font-bold">{sources.length} Documents / 24+ Chunks</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Chat & Results */}
        <div className="lg:col-span-2 space-y-5">
          {/* Query Input Box */}
          <form onSubmit={handleSubmit} className="bg-soc-card border border-soc-border rounded-xl p-4 space-y-3">
            <label className="text-xs font-semibold text-white uppercase tracking-wider font-mono block">
              Ask Defensive Security Question:
            </label>
            <div className="relative">
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="E.g., How should an analyst investigate repeated authentication failures?"
                rows={2}
                className="w-full bg-soc-bg border border-soc-border rounded-lg p-3 text-xs text-white placeholder-soc-muted/70 focus:outline-none focus:border-soc-accent font-sans"
              />
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="absolute right-3 bottom-3 px-4 py-1.5 rounded-lg text-xs font-bold bg-soc-accent text-black hover:bg-soc-accentHover transition flex items-center space-x-1.5 disabled:opacity-50"
              >
                <span>{loading ? 'Retrieving...' : 'Ask Assistant'}</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quick Sample Questions */}
            <div>
              <span className="text-[11px] text-soc-muted block mb-1.5 font-medium">Quick Prompts:</span>
              <div className="flex flex-wrap gap-1.5">
                {sampleQuestions.map((sq, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleAsk(sq)}
                    className="text-[11px] px-2.5 py-1 rounded bg-soc-bg hover:bg-soc-border border border-soc-border text-soc-muted hover:text-white transition text-left"
                  >
                    {sq}
                  </button>
                ))}
              </div>
            </div>
          </form>

          {error && <ErrorMessage message={error} />}

          {/* RAG Answer Display */}
          {response && (
            <div className="bg-gradient-to-br from-soc-card to-soc-cardHover border border-soc-accent/40 rounded-xl p-6 space-y-5 shadow-lg shadow-cyan-950/20">
              <div className="flex items-center justify-between border-b border-soc-border pb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-lg bg-soc-accent/15 border border-soc-accent/30 flex items-center justify-center text-soc-accent">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Grounded Answer</h3>
                    <span className="text-[10px] font-mono text-soc-accent">
                      {response.mode.includes('gemini') ? 'Google Gemini 1.5 Synthesis' : 'Extractive Reference Synthesis (No API Key)'}
                    </span>
                  </div>
                </div>

                <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                  response.sufficient_evidence
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                }`}>
                  {response.sufficient_evidence ? 'Evidence Grounded' : 'Limited Evidence in KB'}
                </span>
              </div>

              {/* Answer Content */}
              <div className="text-xs text-white/95 leading-relaxed whitespace-pre-line bg-soc-bg/60 p-4 rounded-lg border border-soc-border">
                {response.answer}
              </div>

              {/* Citations List */}
              {response.citations.length > 0 && (
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-semibold text-white uppercase tracking-wider font-mono flex items-center space-x-1.5">
                    <FileText className="w-3.5 h-3.5 text-soc-accent" />
                    <span>Retrieved Knowledge Citations ({response.citations.length})</span>
                  </h4>

                  <div className="space-y-2">
                    {response.citations.map((cit, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg bg-soc-bg border border-soc-border overflow-hidden transition"
                      >
                        <button
                          onClick={() => setExpandedCitation(expandedCitation === idx ? null : idx)}
                          className="w-full p-3 flex items-center justify-between text-left hover:bg-soc-cardHover/50 transition text-xs"
                        >
                          <div>
                            <span className="font-semibold text-soc-accent">
                              [{idx + 1}] {cit.source_title}
                            </span>
                            <span className="text-soc-muted font-mono ml-2 text-[11px]">
                              — § {cit.section}
                            </span>
                          </div>
                          <div className="flex items-center space-x-2 shrink-0">
                            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-soc-card text-soc-muted border border-soc-border">
                              Score: {cit.relevance_score}
                            </span>
                            {expandedCitation === idx ? (
                              <ChevronUp className="w-3.5 h-3.5 text-soc-muted" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-soc-muted" />
                            )}
                          </div>
                        </button>

                        {expandedCitation === idx && (
                          <div className="p-3 border-t border-soc-border bg-soc-card/30 text-[11px] font-mono text-soc-muted leading-relaxed whitespace-pre-line">
                            {cit.content_snippet}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Col: Knowledge Library Reference Catalog */}
        <div className="bg-soc-card border border-soc-border rounded-xl p-5 space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-soc-border">
            <BookOpen className="w-4 h-4 text-soc-accent" />
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider font-mono">
              Indexed Defensive Documents
            </h3>
          </div>

          <p className="text-xs text-soc-muted leading-relaxed">
            The local knowledge base contains verified defensive cybersecurity doctrines without needing external web dependencies.
          </p>

          <div className="space-y-3">
            {sources.map((doc, idx) => (
              <div key={idx} className="p-3 rounded-lg bg-soc-bg border border-soc-border text-xs space-y-1.5">
                <div className="font-semibold text-white tracking-tight">{doc.title}</div>
                <div className="flex items-center justify-between text-[11px] font-mono text-soc-muted">
                  <span>{doc.filename}</span>
                  <span className="text-soc-accent">{doc.total_chunks} chunks</span>
                </div>
                {doc.topics && doc.topics.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {doc.topics.slice(0, 3).map((topic, ti) => (
                      <span key={ti} className="text-[10px] px-1.5 py-0.5 rounded bg-soc-card text-soc-muted border border-soc-border font-mono">
                        {topic}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
