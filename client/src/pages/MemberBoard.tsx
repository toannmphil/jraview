import { useState, useEffect, useCallback } from "react";
import { Select, Spin, Empty, Space, Typography, Avatar, App } from "antd";
import { UserOutlined, ReloadOutlined, PlusOutlined } from "@ant-design/icons";
import { getMembers, getIssues } from "../api/jira";
import KanbanBoard from "../components/KanbanBoard";
import CreateIssueModal from "../components/CreateIssueModal";
import type { JiraUser, JiraIssue } from "../types/jira";

const { Text } = Typography;

const PROJECT_KEY = "PT";

export default function MemberBoard() {
  const { message } = App.useApp();
  const [members, setMembers] = useState<JiraUser[]>([]);
  const [selectedMember, setSelectedMember] = useState<string>();
  const [issues, setIssues] = useState<JiraIssue[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [loadingIssues, setLoadingIssues] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  useEffect(() => {
    setLoadingMembers(true);
    getMembers(PROJECT_KEY)
      .then((data) => {
        setMembers(data);
        if (data.length > 0) {
          setSelectedMember(data[0].name);
        }
      })
      .catch(() => message.error("Failed to load members"))
      .finally(() => setLoadingMembers(false));
  }, [message]);

  const loadIssues = useCallback(async () => {
    if (!selectedMember) return;
    setLoadingIssues(true);
    try {
      const result = await getIssues(PROJECT_KEY, selectedMember);
      setIssues(result.issues);
    } catch {
      message.error("Failed to load issues");
    } finally {
      setLoadingIssues(false);
    }
  }, [selectedMember, message]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const selectedMemberData = members.find((m) => m.name === selectedMember);

  if (loadingMembers) {
    return (
      <div style={{ textAlign: "center", padding: 80 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (members.length === 0) {
    return <Empty description="No members found" />;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Member selector */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "#fff",
          padding: "12px 16px",
          borderRadius: 8,
          border: "1px solid #f0f0f0",
        }}
      >
        <Space size={12}>
          {selectedMemberData?.avatarUrls ? (
            <Avatar
              src={selectedMemberData.avatarUrls["32x32"]}
              size={36}
            />
          ) : (
            <Avatar icon={<UserOutlined />} size={36} />
          )}
          <div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              Member
            </Text>
            <br />
            <Select
              value={selectedMember}
              onChange={setSelectedMember}
              style={{ width: 240 }}
              variant="borderless"
              options={members.map((m) => ({
                value: m.name,
                label: (
                  <Space>
                    <Avatar
                      src={m.avatarUrls?.["16x16"]}
                      icon={<UserOutlined />}
                      size={18}
                    />
                    {m.displayName}
                  </Space>
                ),
              }))}
            />
          </div>
        </Space>
        <Space>
          <Text type="secondary">{issues.length} issues</Text>
          <ReloadOutlined
            onClick={loadIssues}
            style={{ cursor: "pointer", color: "#1677ff" }}
          />
          <button
            onClick={() => setCreateModalOpen(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              padding: "6px 12px",
              background: "#1677ff",
              color: "#fff",
              border: "none",
              borderRadius: 6,
              cursor: "pointer",
              fontSize: 13,
            }}
          >
            <PlusOutlined /> New
          </button>
        </Space>
      </div>

      <CreateIssueModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreated={loadIssues}
        defaultAssignee={selectedMember}
      />

      {/* Kanban Board */}
      <KanbanBoard
        issues={issues}
        loading={loadingIssues}
        onRefresh={loadIssues}
      />
    </div>
  );
}
