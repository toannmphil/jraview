import axios from "axios";
import type { JiraProject, JiraUser, JiraSearchResult, JiraIssue, JiraTransition } from "../types/jira";

const api = axios.create({ baseURL: "/api/jira" });

export async function getProjects(): Promise<JiraProject[]> {
  const { data } = await api.get<JiraProject[]>("/projects");
  return data;
}

export async function getMembers(project: string): Promise<JiraUser[]> {
  const { data } = await api.get<JiraUser[]>("/members", { params: { project } });
  return data;
}

export async function getIssues(projectKey: string, assignee: string): Promise<JiraSearchResult> {
  const { data } = await api.get<JiraSearchResult>("/issues", {
    params: { projectKey, assignee },
  });
  return data;
}

export async function getProjectIssues(projectKey: string): Promise<{ issues: JiraIssue[]; total: number }> {
  const { data } = await api.get<{ issues: JiraIssue[]; total: number }>("/project-issues", {
    params: { projectKey },
  });
  return data;
}

export async function getTransitions(issueKey: string): Promise<JiraTransition[]> {
  const { data } = await api.get<JiraTransition[]>(`/transitions/${issueKey}`);
  return data;
}

export async function transitionIssue(issueKey: string, transitionId: string): Promise<void> {
  await api.post(`/transitions/${issueKey}`, { transitionId });
}

export async function assignIssue(issueKey: string, assignee: string | null): Promise<void> {
  await api.put(`/issues/${issueKey}/assign`, { assignee });
}
