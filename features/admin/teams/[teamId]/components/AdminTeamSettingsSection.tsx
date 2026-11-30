import type { CustomSelectOption } from "@/components/CustomSelect";
import type { AdminTeamRow } from "@/features/admin/adminTeamCatalog";
import type { FormEvent } from "react";

import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { useI18n } from "@/contexts/LanguageContext";
import { label } from "@/features/admin/adminUiTokens";
import { AdminSection } from "@/features/admin/components/AdminSection";

import { AdminTeamSettingsBindingFields } from "./AdminTeamSettingsBindingFields";

interface AdminTeamSettingsSectionProps {
  boardOptions: CustomSelectOption<string>[];
  boardSearchLoading: boolean;
  catalogLoading: boolean;
  editBoard: string;
  editQueue: string;
  editSaving: boolean;
  editTitle: string;
  initialTeam: AdminTeamRow;
  isOrgAdmin: boolean;
  queueOptions: CustomSelectOption<string>[];
  onBoardSearchQueryChange: (query: string) => void;
  onSave: (e: FormEvent) => void;
  setEditBoard: (v: string) => void;
  setEditQueue: (v: string) => void;
  setEditTitle: (v: string) => void;
}

export function AdminTeamSettingsSection({
  boardOptions,
  boardSearchLoading,
  catalogLoading,
  editBoard,
  editQueue,
  editSaving,
  editTitle,
  initialTeam,
  isOrgAdmin,
  queueOptions,
  onBoardSearchQueryChange,
  onSave,
  setEditBoard,
  setEditQueue,
  setEditTitle,
}: AdminTeamSettingsSectionProps) {
  const { t } = useI18n();
  return (
    <AdminSection title={t("admin.teamSettings.title")}>
      <form aria-busy={isOrgAdmin && catalogLoading} className="max-w-4xl" onSubmit={(e) => void onSave(e)}>
        <div className={`grid items-end gap-4 ${isOrgAdmin ? "sm:grid-cols-[1fr_1fr_1fr_auto]" : "sm:grid-cols-[1fr_auto]"}`}>
          <div>
            <label className={label} htmlFor="team-edit-title">
              {t("admin.teamSettings.nameLabel")}
            </label>
            <Input
              className="!h-9"
              id="team-edit-title"
              required
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
          </div>
          <AdminTeamSettingsBindingFields
            boardOptions={boardOptions}
            boardSearchLoading={boardSearchLoading}
            catalogLoading={catalogLoading}
            editBoard={editBoard}
            editQueue={editQueue}
            initialTeam={initialTeam}
            isOrgAdmin={isOrgAdmin}
            queueOptions={queueOptions}
            setEditBoard={setEditBoard}
            setEditQueue={setEditQueue}
            onBoardSearchQueryChange={onBoardSearchQueryChange}
          />
          <Button
            className="h-9"
            disabled={editSaving || (isOrgAdmin && catalogLoading)}
            size="sm"
            title={
              isOrgAdmin && catalogLoading ? t("admin.teamSettings.waitCatalog") : undefined
            }
            type="submit"
            variant="primary"
          >
            {editSaving ? t("admin.teamSettings.saveSaving") : t("admin.teamSettings.save")}
          </Button>
        </div>
      </form>
    </AdminSection>
  );
}
