# Quality Gates and Acceptance Criteria

## Evidence and Factuality Standard

All chapters in this guide follow a strict evidence policy:

### Confidence Tags
Every non-obvious technical claim includes a confidence tag:
- **[High]**: Well-documented across multiple public sources (official docs, published papers, open-source code, benchmark reports).
- **[Medium]**: Reasonable inference from public data, observable behavior, or single authoritative source.
- **[Low]**: Hypothesis, extrapolation, or forward-looking prediction.

### Source Requirements
- Use only public, verifiable sources: official documentation, published papers, benchmark reports, and open-source repositories/code.
- Separate facts from hypotheses. Forward-looking statements must be explicitly labeled.
- Avoid absolute ecosystem claims ("everyone uses X"). Use bounded language ("common in many teams as of Mar 2026").
- No unverifiable claims: no insider leaks, no "I heard from someone," no speculation presented as fact.

---

## Phase 1: Deepen Existing Chapters (4, 7, 8, 10, 11, 15)

### Per-Chapter Acceptance Criteria
- [ ] At least 5 high-quality references (docs/papers/repos/benchmarks)
- [ ] At least 1 practical builder takeaway mapped to existing `src/` code
- [ ] Factuality pass: no unverifiable or leak-dependent claims
- [ ] Confidence tags on all non-obvious claims
- [ ] Consistent style with existing chapters (analogies first, then technical depth)

### Chapters Status
| Chapter | Status | Key Additions |
|---------|--------|---------------|
| 04 | Complete | DPO, Constitutional AI, reasoning training, tool-use training |
| 07 | Complete | Reflexion, LATS, Plan-and-Execute, Voyager, SWE-agent |
| 08 | Complete | First-principles vs framework approach, connection to Ch. 17 |
| 10 | Complete | Architecture deep-dives: Claude Code, Cursor, SWE-agent, Devin |
| 11 | Complete | Prompt caching, compaction, context budgets, token economics |
| 15 | Complete | Function-calling fine-tuning, reasoning budgets, model routing, constrained decoding |

---

## Phase 2: Core Builder Chapters (17-20)

### Per-Chapter Acceptance Criteria
- [ ] Clear learning objectives stated at the beginning
- [ ] At least 1 runnable exercise or code task
- [ ] Evaluation checklist readers can execute
- [ ] Cross-links to relevant earlier chapters
- [ ] ASCII diagrams for all architectural concepts

### Chapters Status
| Chapter | Status | Core Content |
|---------|--------|-------------|
| 17 | Complete | Full code walkthrough of mini-coding-agent, every design decision |
| 18 | Complete | 6-layer prompt anatomy, tool descriptions, XML convention, caching |
| 19 | Complete | Eval types, LLM-as-judge, SWE-bench internals, mini-benchmark guide |
| 20 | Complete | Streaming, sandboxing, observability, cost optimization, deployment |

---

## Phase 3: Advanced Chapters (21-24), Code Examples, README

### Per-Chapter Acceptance Criteria
- [ ] Builds on concepts from earlier chapters (explicit cross-references)
- [ ] Includes practical exercises
- [ ] Production-relevant patterns (not just academic)

### Chapters Status
| Chapter | Status | Core Content |
|---------|--------|-------------|
| 21 | Complete | Plan-Execute, Reflexion, state machines, orchestrator-worker, HITL |
| 22 | Complete | Tool-call training, RLHF vs DPO, reasoning models, LoRA, fine-tune decisions |
| 23 | Complete | Screenshot-action loop, Claude Computer Use, Playwright+LLM, Set-of-Mark |
| 24 | Complete | 10 patterns, compound reliability, debugging, anti-patterns, security |

### Infrastructure Status
| Item | Status |
|------|--------|
| README.md updated | Complete |
| Part VI added | Complete |
| Two reading paths | Complete |
| Evidence policy in README | Complete |
| src/5-agent-with-reflection/ | Complete (skeleton) |
| src/6-plan-and-execute-agent/ | Complete (skeleton) |
| src/7-agent-with-evals/ | Complete (skeleton with eval cases) |
| src/8-browser-agent/ | Complete (skeleton) |

---

## Final Consistency Checklist

- [ ] All chapter nav links (previous/next) are correct
- [ ] All cross-chapter references point to correct chapters
- [ ] Terminology is consistent across all 24 chapters
- [ ] ASCII diagrams follow consistent formatting
- [ ] No chapter exceeds reasonable length (target: 500-800 lines)
- [ ] README table of contents matches actual chapter files
