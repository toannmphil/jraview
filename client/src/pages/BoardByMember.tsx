import { useState, useEffect, useCallback } from "react";
import { Tabs, Spin, Empty, Button, App } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { getMembers, getIssues } from "../api/jira";
import IssueTable from "../components/IssueTable";
import CreateIssueModal from "../components/CreateIssueModal";
import type { JiraUser, JiraIssue } from "../types/jira";

const PROJECT_KEY = "PT";

export default function BoardByMember() {
  const { message } = App.useApp();

  const [members, setMembers] = useState<JiraUser[]>([]);
  const [issues, setIssues] = useState<JiraIssue[]>([]);

  const [selectedMember, setSelectedMember] = useState<string>();

  const [loadingMembers, setLoadingMembers] = useState(false);
  const [loadingIssues, setLoadingIssues] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Load members on mount, auto-select first member
  useEffect(() => {
    setLoadingMembers(true);
    getMembers(PROJECT_KEY)
      .then((data) => {
        setMembers(data);
        if (data.length > 0) {
          const first = data[0].name;
          setSelectedMember(first);
          setLoadingIssues(true);
          getIssues(PROJECT_KEY, first)
            .then((result) => setIssues(result.issues))
            .catch(() => message.error("Failed to load issues"))
            .finally(() => setLoadingIssues(false));
        }
      })
      .catch(() => message.error("Failed to load members"))
      .finally(() => setLoadingMembers(false));
  }, [message]);

  // Load issues when member changes
  const loadIssues = useCallback(
    (memberName: string) => {
      setSelectedMember(memberName);
      setLoadingIssues(true);
      getIssues(PROJECT_KEY, memberName)
        .then((result) => setIssues(result.issues))
        .catch(() => message.error("Failed to load issues"))
        .finally(() => setLoadingIssues(false));
    },
    [message]
  );

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setCreateModalOpen(true)}
        >
          Create Issue
        </Button>
      </div>

      <CreateIssueModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreated={() => selectedMember && loadIssues(selectedMember)}
        defaultAssignee={selectedMember}
      />

      {loadingMembers ? (
        <Spin style={{ display: "block", margin: "40px auto" }} />
      ) : members.length === 0 ? (
        <Empty description="No members found" />
      ) : (
        <Tabs
          tabPosition="left"
          activeKey={selectedMember}
          onChange={loadIssues}
          items={members.map((m) => ({
            key: m.name,
            label: m.displayName,
            children: (
              <IssueTable
                issues={issues}
                loading={loadingIssues}
                onRefresh={() => selectedMember && loadIssues(selectedMember)}
              />
            ),
          }))}
        />
      )}
    </div>
  );
}
