"""3-node LangGraph-style maintenance planning pipeline enforcing INV-08 citations."""

from __future__ import annotations

from dataclasses import dataclass

from src.agents.llm_adapter import ProviderName, generate_with_fallback

INSUFFICIENT_CONTEXT_MARKER = "INSUFFICIENT_MANUAL_CONTEXT"


@dataclass(frozen=True)
class ManualStep:
    doc_id: str
    title: str
    page_number: int
    section_ref: str
    instruction: str
    safety_warning: str
    required_tools: list[str]


@dataclass(frozen=True)
class AgentTicketPlan:
    root_cause_ai: str
    checklist_markdown: str
    citations: list[dict[str, str | int]]
    provider_used: str
    used_fallback: bool
    insufficient_context: bool


def run_three_node_agent_workflow(
    *,
    machine_model: str,
    component: str,
    symptoms: list[str],
    predicted_rul: float,
    physics_residual: float,
    manual_steps: list[ManualStep],
    primary_provider: ProviderName = "gemini",
) -> AgentTicketPlan:
    # Node 1 — Diagnosis Agent
    diagnosis_summary = (
        f"Asset {machine_model} ({component}) exhibits {', '.join(symptoms)} "
        f"with RUL={predicted_rul:.1f} and ODE residual={physics_residual:.3f}."
    )

    # Node 2 — Guide Retrieval Agent (INV-08: NEVER hallucinate if Neo4j returned 0 steps!)
    if not manual_steps:
        fallback_md = (
            f"### {INSUFFICIENT_CONTEXT_MARKER}\n\n"
            f"No grounded maintenance manual procedure was found in Neo4j for "
            f"**{machine_model} / {component}**.\n\n"
            "- Escalate to a `MAINTENANCE_ENGINEER`.\n"
            "- Upload the OEM PDF manual under **Knowledge Library** before performing repairs."
        )
        return AgentTicketPlan(
            root_cause_ai=diagnosis_summary,
            checklist_markdown=fallback_md,
            citations=[],
            provider_used="none",
            used_fallback=False,
            insufficient_context=True,
        )

    # Node 3 — Planning Agent (Hybrid LLM with transparent failover)
    tools = sorted({t for step in manual_steps for t in step.required_tools})
    warnings = sorted({step.safety_warning for step in manual_steps if step.safety_warning})
    citations: list[dict[str, str | int]] = [
        {
            "docId": s.doc_id,
            "title": s.title,
            "pageNumber": s.page_number,
            "sectionRef": s.section_ref,
        }
        for s in manual_steps
    ]

    def _build_grounded_markdown(_prompt: str) -> str:
        lines = [
            f"### Root Cause Hypothesis\n{diagnosis_summary}\n",
            "### Required Tools",
            ", ".join(f"`{t}`" for t in tools) if tools else "Standard PPE & inspection kit",
            "\n### Safety Warnings",
        ]
        for w in warnings or ["Lockout/Tagout (LOTO) mandatory before opening housing."]:
            lines.append(f"- **WARNING:** {w}")
        lines.append("\n### Cited Repair Checklist")
        for idx, step in enumerate(manual_steps, start=1):
            cite = f"({step.title} p.{step.page_number} {step.section_ref})"
            lines.append(f"{idx}. [ ] {step.instruction} _{cite}_")
        return "\n".join(lines)

    completion = generate_with_fallback(
        diagnosis_summary,
        primary_provider=primary_provider,
        gemini_call=_build_grounded_markdown,
        ollama_call=_build_grounded_markdown,
    )

    return AgentTicketPlan(
        root_cause_ai=diagnosis_summary,
        checklist_markdown=completion.content,
        citations=citations,
        provider_used=completion.provider,
        used_fallback=completion.used_fallback,
        insufficient_context=False,
    )
