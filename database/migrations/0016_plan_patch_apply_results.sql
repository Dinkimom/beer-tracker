-- Чем закончилось последнее применение черновика агента в спринте: по операциям, с ошибками трекера.
-- Одна строка на владельца черновика; новый черновик заменяет запись, карточки того же — дописывают.
CREATE TABLE plan_patch_apply_results (
    organization_id UUID NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
    sprint_id INTEGER NOT NULL,
    owner_id VARCHAR(255) NOT NULL,
    proposal_id VARCHAR(64) NOT NULL,
    via VARCHAR(16) NOT NULL CHECK (via IN ('agent', 'board')),
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    applied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (organization_id, sprint_id, owner_id)
);

COMMENT ON TABLE plan_patch_apply_results IS 'Результат последнего применения черновика propose_plan_patch (apply_plan_patch или принятие на доске) — блок lastApply в get_sprint_context';
