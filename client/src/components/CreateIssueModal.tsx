import { useState, useEffect } from "react";
import { Modal, Form, Input, Select, Space, Avatar, App } from "antd";
import { UserOutlined } from "@ant-design/icons";
import {
  getIssueTypes,
  getPriorities,
  getMembers,
  createIssue,
} from "../api/jira";
import type { JiraIssueType, JiraPriority, JiraUser } from "../types/jira";

const PROJECT_KEY = "PT";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  defaultAssignee?: string;
}

export default function CreateIssueModal({
  open,
  onClose,
  onCreated,
  defaultAssignee,
}: Props) {
  const { message } = App.useApp();
  const [form] = Form.useForm();

  const [issueTypes, setIssueTypes] = useState<JiraIssueType[]>([]);
  const [priorities, setPriorities] = useState<JiraPriority[]>([]);
  const [members, setMembers] = useState<JiraUser[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [loadingMeta, setLoadingMeta] = useState(false);

  useEffect(() => {
    if (!open) return;

    setLoadingMeta(true);
    Promise.all([
      getIssueTypes(PROJECT_KEY),
      getPriorities(),
      getMembers(PROJECT_KEY),
    ])
      .then(([types, prios, mems]) => {
        setIssueTypes(types.filter((t) => !t.subtask));
        setPriorities(prios);
        setMembers(mems);
      })
      .catch(() => message.error("Failed to load form data"))
      .finally(() => setLoadingMeta(false));

    // Reset form with defaults
    form.resetFields();
    if (defaultAssignee) {
      form.setFieldValue("assignee", defaultAssignee);
    }
  }, [open, form, defaultAssignee, message]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);

      const result = await createIssue({
        projectKey: PROJECT_KEY,
        issueTypeId: values.issueTypeId,
        summary: values.summary,
        assignee: values.assignee,
        priorityId: values.priorityId,
        epicKey: values.epicKey,
      });

      message.success(`Created ${result.key}`);
      onCreated();
      onClose();
    } catch (err: any) {
      if (err?.errorFields) return; // form validation
      message.error("Failed to create issue");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="Create Issue"
      open={open}
      onCancel={onClose}
      onOk={handleSubmit}
      okText="Create"
      confirmLoading={submitting}
      destroyOnClose
      width={520}
    >
      <Form
        form={form}
        layout="vertical"
        style={{ marginTop: 16 }}
      >
        <Form.Item
          name="issueTypeId"
          label="Issue Type"
          rules={[{ required: true, message: "Select issue type" }]}
        >
          <Select
            placeholder="Select type"
            loading={loadingMeta}
            options={issueTypes.map((t) => ({
              value: t.id,
              label: (
                <Space>
                  {t.iconUrl && (
                    <img
                      src={t.iconUrl}
                      alt={t.name}
                      style={{ width: 16, height: 16 }}
                    />
                  )}
                  {t.name}
                </Space>
              ),
            }))}
          />
        </Form.Item>

        <Form.Item
          name="summary"
          label="Summary"
          rules={[{ required: true, message: "Enter summary" }]}
        >
          <Input.TextArea
            placeholder="What needs to be done?"
            autoSize={{ minRows: 2, maxRows: 4 }}
            maxLength={255}
            showCount
          />
        </Form.Item>

        <Form.Item name="assignee" label="Assignee">
          <Select
            placeholder="Unassigned"
            allowClear
            loading={loadingMeta}
            showSearch
            filterOption={(input, option) =>
              (option?.label as string ?? "")
                .toLowerCase()
                .includes(input.toLowerCase())
            }
            options={members.map((m) => ({
              value: m.name,
              label: m.displayName,
              children: (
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
            optionRender={(option) => {
              const member = members.find((m) => m.name === option.value);
              return (
                <Space>
                  <Avatar
                    src={member?.avatarUrls?.["16x16"]}
                    icon={<UserOutlined />}
                    size={18}
                  />
                  {member?.displayName ?? option.label}
                </Space>
              );
            }}
          />
        </Form.Item>

        <Form.Item name="priorityId" label="Priority">
          <Select
            placeholder="Default priority"
            allowClear
            loading={loadingMeta}
            options={priorities.map((p) => ({
              value: p.id,
              label: (
                <Space>
                  <img
                    src={p.iconUrl}
                    alt={p.name}
                    style={{ width: 16, height: 16 }}
                  />
                  {p.name}
                </Space>
              ),
            }))}
          />
        </Form.Item>

        <Form.Item name="epicKey" label="Epic Link">
          <Input placeholder="e.g. PT-123 (optional)" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
