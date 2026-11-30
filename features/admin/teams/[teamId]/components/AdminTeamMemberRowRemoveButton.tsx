import { HeaderIconButton } from "@/components/HeaderIconButton";
import { Icon } from "@/components/Icon";
import { useI18n } from "@/contexts/LanguageContext";

export function AdminTeamMemberRowRemoveButton({
  busy,
  displayName,
  onRemove,
}: {
  busy: boolean;
  displayName: string;
  onRemove: () => void;
}) {
  const { t } = useI18n();

  return (
    <div className="flex shrink-0 items-center justify-end">
      <HeaderIconButton
        aria-label={t("admin.teamMemberRow.removeAria", { name: displayName })}
        disabled={busy}
        title={t("admin.teamMemberRow.removeTitle")}
        tone="danger"
        onClick={onRemove}
      >
        <Icon className="h-4 w-4" name={busy ? "loader" : "x"} />
      </HeaderIconButton>
    </div>
  );
}
