import { useMemo } from "react";
import { Card, Tag, Typography, Badge, Avatar, Tooltip, Empty } from "antd";
import {
  ClockCircleOutlined,
  FireOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import StatusTransition from "./StatusTransition";
import type { JiraIssue } from "../types/jira";

dayjs.extend(relativeTime);

const { Text, Paragraph } = Typography;

const issueTypeColors: Record<string, string> = {
  Epic: "purple",
  Story: "green",
  Task: "blue",
  "Sub-task": "cyan",
  Bug: "red",
};

const categoryOrder = ["new", "indeterminate", "done"];
const categoryLabels: Record<string, string> = {
  new: "To Do",
  indeterminate: "In Progress",
  done: "Done",
};
const categoryHeaderColors: Record<string, string> = {
  new: "#8c8c8c",
  indeterminate: "#1677ff",
  done: "#52c41a",
};

interface Props {
  issues: JiraIssue[];
  loading: boolean;
  onRefresh: () => void;
}

export default function KanbanBoard({ issues, loading, onRefresh }: Props) {
  const columns = useMemo(() => {
    const grouped: Record<string, JiraIssue[]> = {
      new: [],
      indeterminate: [],
      done: [],
    };

    for (const issue of issues) {
      const catKey = issue.fields.status.statusCategory.key;
      if (grouped[catKey]) {
        grouped[catKey].push(issue);
      } else {
        grouped["indeterminate"].push(issue);
      }
    }

    return categoryOrder.map((key) => ({
      key,
      label: categoryLabels[key],
      color: categoryHeaderColors[key],
      issues: grouped[key],
    }));
  }, [issues]);

  if (!loading && issues.length === 0) {
    return <Empty description="No issues" />;
  }

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: 16,
        minHeight: 400,
        opacity: loading ? 0.5 : 1,
        transition: "opacity 0.2s",
      }}
    >
      {columns.map((col) => (
        <div
          key={col.key}
          style={{
            background: "#fafafa",
            borderRadius: 8,
            padding: 12,
            border: "1px solid #f0f0f0",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 12,
              paddingBottom: 8,
              borderBottom: `2px solid ${col.color}`,
            }}
          >
            <Text strong style={{ fontSize: 14 }}>
              {col.label}
            </Text>
            <Badge
              count={col.issues.length}
              style={{ backgroundColor: col.color }}
            />
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              maxHeight: "calc(100vh - 280px)",
              overflowY: "auto",
            }}
          >
            {col.issues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} onRefresh={onRefresh} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function IssueCard({
  issue,
  onRefresh,
}: {
  issue: JiraIssue;
  onRefresh: () => void;
}) {
  const isStale = dayjs().diff(dayjs(issue.fields.updated), "day") > 3;
  const typeName = issue.fields.issuetype.name;

  return (
    <Card
      size="small"
      style={{
        borderLeft: `3px solid ${
          issueTypeColors[typeName] === "purple"
            ? "#722ed1"
            : issueTypeColors[typeName] === "green"
              ? "#52c41a"
              : issueTypeColors[typeName] === "blue"
                ? "#1677ff"
                : issueTypeColors[typeName] === "cyan"
                  ? "#13c2c2"
                  : issueTypeColors[typeName] === "red"
                    ? "#f5222d"
                    : "#d9d9d9"
        }`,
        borderRadius: 6,
      }}
      hoverable
    >
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>
          {issue.key}
        </Text>
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          {isStale && (
            <Tooltip title="No update > 3 days">
              <FireOutlined style={{ color: "#fa8c16", fontSize: 12 }} />
            </Tooltip>
          )}
          <Tag
            color={issueTypeColors[typeName] ?? "default"}
            style={{ margin: 0, fontSize: 11, lineHeight: "18px", padding: "0 4px" }}
          >
            {typeName}
          </Tag>
        </div>
      </div>

      <Paragraph
        ellipsis={{ rows: 2 }}
        style={{ margin: "4px 0 8px", fontSize: 13, lineHeight: 1.4 }}
      >
        {issue.fields.summary}
      </Paragraph>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <StatusTransition
          issueKey={issue.key}
          statusName={issue.fields.status.name}
          statusCategoryName={issue.fields.status.statusCategory.name}
          onTransitioned={onRefresh}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Tooltip title={`Priority: ${issue.fields.priority.name}`}>
            <img
              src={issue.fields.priority.iconUrl}
              alt={issue.fields.priority.name}
              style={{ width: 14, height: 14 }}
            />
          </Tooltip>
          <Tooltip title={dayjs(issue.fields.updated).fromNow()}>
            <ClockCircleOutlined style={{ fontSize: 11, color: "#8c8c8c" }} />
          </Tooltip>
          {issue.fields.assignee?.avatarUrls && (
            <Tooltip title={issue.fields.assignee.displayName}>
              <Avatar
                src={issue.fields.assignee.avatarUrls["16x16"]}
                size={20}
              />
            </Tooltip>
          )}
        </div>
      </div>
    </Card>
  );
}
