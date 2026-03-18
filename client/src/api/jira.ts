import axios from "axios";
import type { JiraProject, JiraUser, JiraSearchResult } from "../types/jira";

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
