// PhysioTwin Neo4j 5 GraphRAG Constraints & Indexes (docs/04_DATABASE_SCHEMA.md Section 6)
CREATE CONSTRAINT machine_model_unique IF NOT EXISTS FOR (m:MachineModel) REQUIRE m.name IS UNIQUE;
CREATE CONSTRAINT doc_id_unique IF NOT EXISTS FOR (d:KnowledgeDocument) REQUIRE d.doc_id IS UNIQUE;
CREATE INDEX symptom_name_idx IF NOT EXISTS FOR (s:Symptom) ON (s.name);
CREATE INDEX root_cause_key_idx IF NOT EXISTS FOR (r:RootCause) ON (r.key);
