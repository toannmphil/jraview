import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Card,
  Row,
  Col,
  Statistic,
  Progress,
  Typography,
  Avatar,
  Tag,
  Table,
  Spin,
  Collapse,
  Badge,
  Tooltip,
  App,
} from "antd";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  FireOutlined,
  PlusOutlined,
  UserOutlined,
} from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { getProjectIssues, getMembers } from "../api/jira";
import StatusTransition from "../components/StatusTransition";
import CreateIssueModal from "../components/CreateIssueModal";
import type { JiraIssue, JiraUser, MemberWorkload } from "../types/jira";

dayjs.extend(relativeTime);

const { Title, Text } = Typography;

const PROJECT_KEY = "PT";

const issueTypeColors: Record<string, string> = {
  Epic: "purple",
  Story: "green",
  Task: "blue",
  "Sub-task": "cyan",
  Bug: "red",
};

export default function PODashboard() {
  const { message } = App.useApp();
  const [issues, setIssues] = useState<JiraIssue[]>([]);
  const [members, setMembers] = useState<JiraUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [issueData, memberData] = await Promise.all([
        getProjectIssues(PROJECT_KEY),
        getMembers(PROJECT_KEY),
      ]);
      setIssues(issueData.issues);
      setMembers(memberData);
    } catch {
      message.error("Failed to load project data");
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Computed stats
  const stats = useMemo(() => {
    const todo = issues.filter(
      (i) => i.fields.status.statusCategory.key === "new"
    ).length;
    const inProgress = issues.filter(
      (i) => i.fields.status.statusCategory.key === "indeterminate"
    ).length;
    const done = issues.filter(
      (i) => i.fields.status.statusCategory.key === "done"
    ).length;
    const total = issues.length;
    const donePercent = total > 0 ? Math.round((done / total) * 100) : 0;
    const stale = issues.filter(
      (i) =>
        i.fields.status.statusCategory.key !== "done" &&
        dayjs().diff(dayjs(i.fields.updated), "day") > 3
    ).length;

    return { todo, inProgress, done, total, donePercent, stale };
  }, [issues]);

  // Member workload
  const workloads = useMemo<MemberWorkload[]>(() => {
    return members.map((m) => {
      const memberIssues = issues.filter(
        (i) => i.fields.assignee?.name === m.name
      );
      return {
        member: m,
        issues: memberIssues,
        todoCount: memberIssues.filter(
          (i) => i.fields.status.statusCategory.key === "new"
        ).length,
        inProgressCount: memberIssues.filter(
          (i) => i.fields.status.statusCategory.key === "indeterminate"
        ).length,
        doneCount: memberIssues.filter(
          (i) => i.fields.status.statusCategory.key === "done"
        ).length,
        totalCount: memberIssues.length,
      };
    });
  }, [issues, members]);

  // Epics with child issues
  const epics = useMemo(() => {
    const epicIssues = issues.filter(
      (i) => i.fields.issuetype.name === "Epic"
    );
    return epicIssues.map((epic) => {
      const children = issues.filter(
        (i) =>
          i.fields.customfield_10014 === epic.key &&
          i.fields.issuetype.name !== "Epic"
      );
      const childDone = children.filter(
        (c) => c.fields.status.statusCategory.key === "done"
      ).length;
      const progress =
        children.length > 0
          ? Math.round((childDone / children.length) * 100)
          : 0;
      return { epic, children, childDone, progress };
    });
  }, [issues]);

  // Issue table columns (for member detail)
  const issueColumns: ColumnsType<JiraIssue> = [
    {
      title: "Key",
      dataIndex: "key",
      width: 100,
      render: (key: string) => <Text strong style={{ fontSize: 12 }}>{key}</Text>,
    },
    {
      title: "Type",
      dataIndex: ["fields", "issuetype", "name"],
      width: 90,
      render: (name: string) => (
        <Tag
          color={issueTypeColors[name] ?? "default"}
          style={{ fontSize: 11 }}
        >
          {name}
        </Tag>
      ),
    },
    {
      title: "Summary",
      dataIndex: ["fields", "summary"],
      ellipsis: true,
      render: (text: string) => <Text style={{ fontSize: 13 }}>{text}</Text>,
    },
    {
      title: "Status",
      width: 140,
      render: (_: any, record: JiraIssue) => (
        <StatusTransition
          issueKey={record.key}
          statusName={record.fields.status.name}
          statusCategoryName={record.fields.status.statusCategory.name}
          onTransitioned={loadData}
        />
      ),
    },
    {
      title: "Priority",
      dataIndex: ["fields", "priority"],
      width: 90,
      render: (_: any, record: JiraIssue) => (
        <Tooltip title={record.fields.priority.name}>
          <img
            src={record.fields.priority.iconUrl}
            alt={record.fields.priority.name}
            style={{ width: 16, height: 16 }}
          />
        </Tooltip>
      ),
    },
    {
      title: "Updated",
      dataIndex: ["fields", "updated"],
      width: 110,
      render: (date: string) => (
        <Tooltip title={dayjs(date).format("YYYY-MM-DD HH:mm")}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {dayjs(date).fromNow()}
          </Text>
        </Tooltip>
      ),
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: 80 }}>
        <Spin size="large" />
        <div style={{ marginTop: 16 }}>
          <Text type="secondary">Loading project data...</Text>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Action Bar */}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button
          onClick={() => setCreateModalOpen(true)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "8px 16px",
            background: "#1677ff",
            color: "#fff",
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
            fontSize: 14,
            fontWeight: 500,
          }}
        >
          <PlusOutlined /> Create Issue
        </button>
      </div>

      <CreateIssueModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreated={loadData}
      />

      {/* Overview Stats */}
      <Row gutter={16}>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic
              title="Total Issues"
              value={stats.total}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic
              title="To Do"
              value={stats.todo}
              valueStyle={{ color: "#8c8c8c" }}
              prefix={<ExclamationCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic
              title="In Progress"
              value={stats.inProgress}
              valueStyle={{ color: "#1677ff" }}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic
              title="Done"
              value={stats.done}
              valueStyle={{ color: "#52c41a" }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {/* Progress + Stale Warning */}
      <Row gutter={16}>
        <Col xs={24} sm={16}>
          <Card size="small" title="Overall Progress">
            <Progress
              percent={stats.donePercent}
              status="active"
              strokeColor={{ "0%": "#1677ff", "100%": "#52c41a" }}
              format={(p) => `${p}% Done`}
            />
            <div style={{ marginTop: 8 }}>
              <Text type="secondary">
                {stats.done} of {stats.total} issues completed
              </Text>
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small">
            <Statistic
              title="Stale Issues (>3 days)"
              value={stats.stale}
              valueStyle={{
                color: stats.stale > 0 ? "#fa8c16" : "#52c41a",
              }}
              prefix={<FireOutlined />}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              No update in 3+ days
            </Text>
          </Card>
        </Col>
      </Row>

      {/* Epic Progress */}
      {epics.length > 0 && (
        <Card size="small" title={<Title level={5} style={{ margin: 0 }}>Epic Progress</Title>}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {epics.map(({ epic, children, childDone, progress }) => (
              <div key={epic.id}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 4,
                  }}
                >
                  <div>
                    <Tag color="purple" style={{ marginRight: 8 }}>
                      {epic.key}
                    </Tag>
                    <Text strong style={{ fontSize: 13 }}>
                      {epic.fields.summary}
                    </Text>
                  </div>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {childDone}/{children.length} stories
                  </Text>
                </div>
                <Progress
                  percent={progress}
                  size="small"
                  strokeColor={progress === 100 ? "#52c41a" : "#1677ff"}
                />
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Member Workload */}
      <Card
        size="small"
        title={
          <Title level={5} style={{ margin: 0 }}>
            Team Workload by Member
          </Title>
        }
      >
        <Collapse
          accordion
          items={workloads.map((wl) => {
            const isOverloaded =
              wl.inProgressCount > 5 || wl.totalCount - wl.doneCount > 10;
            const memberProgress =
              wl.totalCount > 0
                ? Math.round((wl.doneCount / wl.totalCount) * 100)
                : 0;

            return {
              key: wl.member.name,
              label: (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    width: "100%",
                  }}
                >
                  <Avatar
                    src={wl.member.avatarUrls?.["24x24"]}
                    icon={<UserOutlined />}
                    size={28}
                  />
                  <Text strong style={{ minWidth: 140 }}>
                    {wl.member.displayName}
                  </Text>
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      flex: 1,
                      alignItems: "center",
                    }}
                  >
                    <Badge
                      count={wl.todoCount}
                      style={{ backgroundColor: "#8c8c8c" }}
                      size="small"
                      title="To Do"
                    />
                    <Badge
                      count={wl.inProgressCount}
                      style={{ backgroundColor: "#1677ff" }}
                      size="small"
                      title="In Progress"
                    />
                    <Badge
                      count={wl.doneCount}
                      style={{ backgroundColor: "#52c41a" }}
                      size="small"
                      title="Done"
                    />
                    {isOverloaded && (
                      <Tag color="red" style={{ marginLeft: 4, fontSize: 11 }}>
                        Overloaded
                      </Tag>
                    )}
                  </div>
                  <Progress
                    percent={memberProgress}
                    size="small"
                    style={{ width: 120, margin: 0 }}
                    strokeColor={memberProgress === 100 ? "#52c41a" : "#1677ff"}
                  />
                </div>
              ),
              children: (
                <Table<JiraIssue>
                  columns={issueColumns}
                  dataSource={wl.issues}
                  rowKey="id"
                  size="small"
                  pagination={false}
                  scroll={{ y: 400 }}
                />
              ),
            };
          })}
        />
      </Card>
    </div>
  );
}
