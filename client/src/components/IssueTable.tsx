import { Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import StatusTransition from "./StatusTransition";
import type { JiraIssue } from "../types/jira";

const { Text } = Typography;

const issueTypeColors: Record<string, string> = {
  Epic: "purple",
  Story: "green",
  Task: "blue",
  "Sub-task": "cyan",
  Bug: "red",
};

interface Props {
  issues: JiraIssue[];
  loading: boolean;
  onRefresh?: () => void;
}

export default function IssueTable({ issues, loading, onRefresh }: Props) {
  const columns: ColumnsType<JiraIssue> = [
    {
      title: "Key",
      dataIndex: "key",
      width: 120,
      sorter: (a, b) => a.key.localeCompare(b.key),
      render: (key: string) => <Text strong>{key}</Text>,
    },
    {
      title: "Type",
      dataIndex: ["fields", "issuetype", "name"],
      width: 100,
      filters: [
        { text: "Epic", value: "Epic" },
        { text: "Story", value: "Story" },
        { text: "Task", value: "Task" },
        { text: "Sub-task", value: "Sub-task" },
        { text: "Bug", value: "Bug" },
      ],
      onFilter: (value, record) => record.fields.issuetype.name === value,
      render: (name: string, record: JiraIssue) => (
        <Tag color={issueTypeColors[name] ?? "default"}>
          <img
            src={record.fields.issuetype.iconUrl}
            alt={name}
            style={{ width: 14, height: 14, marginRight: 4, verticalAlign: "middle" }}
          />
          {name}
        </Tag>
      ),
    },
    {
      title: "Summary",
      dataIndex: ["fields", "summary"],
      ellipsis: true,
      sorter: (a, b) => a.fields.summary.localeCompare(b.fields.summary),
    },
    {
      title: "Status",
      width: 140,
      filters: [...new Set(issues.map((i) => i.fields.status.name))].map(
        (s) => ({ text: s, value: s })
      ),
      onFilter: (value, record) => record.fields.status.name === value,
      render: (_: any, record: JiraIssue) => (
        <StatusTransition
          issueKey={record.key}
          statusName={record.fields.status.name}
          statusCategoryName={record.fields.status.statusCategory.name}
          onTransitioned={onRefresh}
        />
      ),
    },
    {
      title: "Priority",
      dataIndex: ["fields", "priority", "name"],
      width: 110,
      sorter: (a, b) =>
        parseInt(a.fields.priority.id) - parseInt(b.fields.priority.id),
      render: (name: string, record: JiraIssue) => (
        <span>
          <img
            src={record.fields.priority.iconUrl}
            alt={name}
            style={{ width: 14, height: 14, marginRight: 4, verticalAlign: "middle" }}
          />
          {name}
        </span>
      ),
    },
    {
      title: "Updated",
      dataIndex: ["fields", "updated"],
      width: 140,
      sorter: (a, b) =>
        dayjs(a.fields.updated).unix() - dayjs(b.fields.updated).unix(),
      defaultSortOrder: "descend",
      render: (date: string) => dayjs(date).format("YYYY-MM-DD HH:mm"),
    },
  ];

  return (
    <Table<JiraIssue>
      columns={columns}
      dataSource={issues}
      rowKey="id"
      loading={loading}
      size="middle"
      pagination={{ pageSize: 50, showSizeChanger: true, showTotal: (t) => `${t} issues` }}
      rowClassName={(record) =>
        record.fields.issuetype.name === "Epic" ? "epic-row" : ""
      }
    />
  );
}
