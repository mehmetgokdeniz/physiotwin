from src.agents.llm_adapter import generate_with_fallback
from src.agents.workflow import (
    INSUFFICIENT_CONTEXT_MARKER,
    ManualStep,
    run_three_node_agent_workflow,
)


def test_llm_adapter_falls_back_from_gemini_to_ollama() -> None:
    def _fail_gemini(_prompt: str) -> str:
        raise TimeoutError("Gemini API timeout")

    def _ok_ollama(_prompt: str) -> str:
        return "ollama-response"

    result = generate_with_fallback(
        "diagnose",
        primary_provider="gemini",
        gemini_call=_fail_gemini,
        ollama_call=_ok_ollama,
    )
    assert result.provider == "ollama"
    assert result.used_fallback is True
    assert result.content == "ollama-response"


def test_zero_manual_context_emits_insufficient_marker_inv08() -> None:
    plan = run_three_node_agent_workflow(
        machine_model="UNKNOWN-RIG-99",
        component="stator",
        symptoms=["high_temp"],
        predicted_rul=12.0,
        physics_residual=14.2,
        manual_steps=[],
    )
    assert plan.insufficient_context is True
    assert INSUFFICIENT_CONTEXT_MARKER in plan.checklist_markdown
    assert plan.citations == []


def test_grounded_workflow_includes_citations_and_safety_warnings() -> None:
    step = ManualStep(
        doc_id="doc-01",
        title="SKF Bearing Manual",
        page_number=14,
        section_ref="§3.2",
        instruction="Replace drive-end 6205 bearing using induction heater.",
        safety_warning="Disconnect power & apply LOTO.",
        required_tools=["torque_wrench", "bearing_puller"],
    )
    plan = run_three_node_agent_workflow(
        machine_model="DC-12V-RIG",
        component="drive_end_bearing",
        symptoms=["high_bpfo_vibration"],
        predicted_rul=8.5,
        physics_residual=22.4,
        manual_steps=[step],
    )
    assert plan.insufficient_context is False
    assert len(plan.citations) == 1
    assert "SKF Bearing Manual p.14 §3.2" in plan.checklist_markdown
    assert "Disconnect power & apply LOTO." in plan.checklist_markdown
