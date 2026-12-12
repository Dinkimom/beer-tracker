-- Превью снятия карточки помнит целевой спринт (deletePosition.moveToSprintId):
-- принятие черновика на доске переносит задачу в трекере так же, как apply_plan_patch.
ALTER TABLE plan_patch_position_previews
    ADD COLUMN move_to_sprint_id INTEGER;
