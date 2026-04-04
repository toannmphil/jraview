import { useState } from "react";
import { Dropdown, Tag, App } from "antd";
import { SwapOutlined } from "@ant-design/icons";
import { getTransitions, transitionIssue } from "../api/jira";
import type { JiraTransition } from "../types/jira";
import type { MenuProps } from "antd";

const statusCategoryColors: Record<string, string> = {
  "To Do": "default",
  "In Progress": "processing",
  Done: "success",
};

interface Props {
  issueKey: string;
  statusName: string;
  statusCategoryName: string;
  onTransitioned?: () => void;
}

export default function StatusTransition({
  issueKey,
  statusName,
  statusCategoryName,
  onTransitioned,
}: Props) {
  const { message } = App.useApp();
  const [transitions, setTransitions] = useState<JiraTransition[]>([]);
  const [loading, setLoading] = useState(false);

  const loadTransitions = async () => {
    setLoading(true);
    try {
      const data = await getTransitions(issueKey);
      setTransitions(data);
    } catch {
      message.error("Failed to load transitions");
    } finally {
      setLoading(false);
    }
  };

  const handleTransition = async (transitionId: string, toName: string) => {
    try {
      await transitionIssue(issueKey, transitionId);
      message.success(`${issueKey} -> ${toName}`);
      onTransitioned?.();
    } catch {
      message.error(`Failed to transition ${issueKey}`);
    }
  };

  const items: MenuProps["items"] = transitions.map((t) => ({
    key: t.id,
    label: (
      <span>
        <SwapOutlined style={{ marginRight: 6 }} />
        {t.name} → <strong>{t.to.name}</strong>
      </span>
    ),
    onClick: () => handleTransition(t.id, t.to.name),
  }));

  return (
    <Dropdown
      menu={{ items }}
      trigger={["click"]}
      onOpenChange={(open) => {
        if (open) loadTransitions();
      }}
    >
      <Tag
        color={statusCategoryColors[statusCategoryName] ?? "default"}
        style={{ cursor: "pointer", userSelect: "none" }}
      >
        {loading ? "..." : statusName} ▾
      </Tag>
    </Dropdown>
  );
}
