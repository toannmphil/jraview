import { useState } from "react";
import { Dropdown, Tag, App } from "antd";
import {
  SwapOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  LoadingOutlined,
  ExclamationCircleOutlined,
} from "@ant-design/icons";
import { getTransitions, transitionIssue } from "../api/jira";
import type { JiraTransition } from "../types/jira";
import type { MenuProps } from "antd";

const statusCategoryColors: Record<string, string> = {
  "To Do": "default",
  "In Progress": "processing",
  Done: "success",
};

const transitionCategoryIcons: Record<string, React.ReactNode> = {
  new: <ExclamationCircleOutlined style={{ color: "#8c8c8c" }} />,
  indeterminate: <ClockCircleOutlined style={{ color: "#1677ff" }} />,
  done: <CheckCircleOutlined style={{ color: "#52c41a" }} />,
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
  const [transitioning, setTransitioning] = useState(false);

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
    setTransitioning(true);
    try {
      await transitionIssue(issueKey, transitionId);
      message.success(
        <span>
          <strong>{issueKey}</strong> moved to <strong>{toName}</strong>
        </span>
      );
      onTransitioned?.();
    } catch {
      message.error(`Failed to transition ${issueKey}`);
    } finally {
      setTransitioning(false);
    }
  };

  const items: MenuProps["items"] = transitions.map((t) => {
    const icon =
      transitionCategoryIcons[t.to.statusCategory.key] ?? (
        <SwapOutlined />
      );
    return {
      key: t.id,
      icon,
      label: (
        <span>
          {t.name} <span style={{ color: "#8c8c8c" }}>&rarr;</span>{" "}
          <strong>{t.to.name}</strong>
        </span>
      ),
      onClick: () => handleTransition(t.id, t.to.name),
    };
  });

  return (
    <Dropdown
      menu={{ items }}
      trigger={["click"]}
      onOpenChange={(open) => {
        if (open) loadTransitions();
      }}
      disabled={transitioning}
    >
      <Tag
        color={statusCategoryColors[statusCategoryName] ?? "default"}
        style={{
          cursor: transitioning ? "wait" : "pointer",
          userSelect: "none",
          transition: "all 0.2s",
          opacity: transitioning ? 0.6 : 1,
        }}
      >
        {transitioning ? (
          <LoadingOutlined style={{ marginRight: 4 }} />
        ) : null}
        {loading ? "..." : statusName} {transitioning ? "" : "▾"}
      </Tag>
    </Dropdown>
  );
}
