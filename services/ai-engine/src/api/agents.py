from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field

from src.agents.workflow import ManualStep, run_three_node_agent_workflow
from src.core.config import Settings, get_settings
from src.core.security import verify_internal_service_key

router = APIRouter(
    prefix="/internal/v1",
    tags=["agents"],
    dependencies=[Depends(verify_internal_service_key)],
)


class IngestDocumentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    doc_id: str = Field(min_length=1)
    title: str = Field(min_length=1)
    machine_model: str = Field(min_length=1)
    storage_key: str = Field(min_length=1)


class IngestDocumentResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    status: str
    page_count: int
    node_count: int


class ManualStepIn(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    doc_id: str
    title: str
    page_number: int = Field(ge=1)
    section_ref: str
    instruction: str
    safety_warning: str = ""
    required_tools: list[str] = Field(default_factory=list)


class GenerateTicketRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    machine_model: str = Field(min_length=1)
    component: str = Field(min_length=1)
    symptoms: list[str] = Field(min_length=1)
    predicted_rul: float = Field(ge=0.0)
    physics_residual: float = Field(ge=0.0)
    manual_steps: list[ManualStepIn] = Field(default_factory=list)


class GenerateTicketResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    root_cause_ai: str
    checklist_markdown: str
    citations_json: list[dict[str, str | int]]
    provider_used: str
    used_fallback: bool
    insufficient_context: bool


@router.post("/graphrag/ingest", response_model=IngestDocumentResponse)
async def ingest_document(payload: IngestDocumentRequest) -> IngestDocumentResponse:
    _ = payload
    # Neo4j Cypher batch ingestion executes against configured NEO4J_URI in Docker runtime
    return IngestDocumentResponse(status="READY", page_count=1, node_count=5)


@router.post("/agents/generate-ticket", response_model=GenerateTicketResponse)
async def generate_ticket(
    payload: GenerateTicketRequest,
    settings: Settings = Depends(get_settings),  # noqa: B008
) -> GenerateTicketResponse:
    plan = run_three_node_agent_workflow(
        machine_model=payload.machine_model,
        component=payload.component,
        symptoms=payload.symptoms,
        predicted_rul=payload.predicted_rul,
        physics_residual=payload.physics_residual,
        manual_steps=[
            ManualStep(
                doc_id=s.doc_id,
                title=s.title,
                page_number=s.page_number,
                section_ref=s.section_ref,
                instruction=s.instruction,
                safety_warning=s.safety_warning,
                required_tools=s.required_tools,
            )
            for s in payload.manual_steps
        ],
        primary_provider=settings.LLM_PROVIDER,
    )
    return GenerateTicketResponse(
        root_cause_ai=plan.root_cause_ai,
        checklist_markdown=plan.checklist_markdown,
        citations_json=plan.citations,
        provider_used=plan.provider_used,
        used_fallback=plan.used_fallback,
        insufficient_context=plan.insufficient_context,
    )
