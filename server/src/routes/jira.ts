import { Router, Request, Response } from "express";
import jiraClient from "../services/jiraClient.js";
import type { JiraSearchResult, JiraProject, JiraUser } from "../types/jira.js";

const router = Router();

// GET /api/jira/projects
router.get("/projects", async (_req: Request, res: Response) => {
  try {
    const { data } = await jiraClient.get<JiraProject[]>("/project");
    res.json(data);
  } catch (err: any) {
    console.error("Error fetching projects:", err.message);
    res.status(err.response?.status ?? 500).json({ error: "Failed to fetch projects" });
  }
});

// GET /api/jira/members?project=KEY
// Lấy danh sách assignee thực tế có issue trong project bằng JQL
router.get("/members", async (req: Request, res: Response) => {
  const project = req.query.project as string;
  if (!project) {
    res.status(400).json({ error: "project query param is required" });
    return;
  }
  try {
    // Search all issues in project, only fetch assignee field
    const { data } = await jiraClient.post<JiraSearchResult>("/search", {
      jql: `project = "${project}" AND assignee IS NOT EMPTY`,
      fields: ["assignee"],
      maxResults: 1000,
    });

    // Extract unique assignees
    const memberMap = new Map<string, JiraUser>();
    for (const issue of data.issues) {
      const assignee = issue.fields.assignee;
      if (assignee && !memberMap.has(assignee.name)) {
        memberMap.set(assignee.name, assignee);
      }
    }

    // Sort by displayName
    const members = [...memberMap.values()].sort((a, b) =>
      a.displayName.localeCompare(b.displayName)
    );

    res.json(members);
  } catch (err: any) {
    console.error("Error fetching members:", err.message, err.response?.data);
    res.status(err.response?.status ?? 500).json({ error: "Failed to fetch members", detail: err.response?.data });
  }
});

// GET /api/jira/issues?projectKey=KEY&assignee=username
router.get("/issues", async (req: Request, res: Response) => {
  const { projectKey, assignee } = req.query as { projectKey?: string; assignee?: string };
  if (!projectKey || !assignee) {
    res.status(400).json({ error: "projectKey and assignee query params are required" });
    return;
  }

  const jql = `project = "${projectKey}" AND assignee = "${assignee}" ORDER BY issuetype ASC, priority ASC`;

  try {
    const { data } = await jiraClient.post<JiraSearchResult>("/search", {
      jql,
      fields: [
        "summary",
        "status",
        "issuetype",
        "priority",
        "assignee",
        "created",
        "updated",
        "customfield_10014",
      ],
      maxResults: 200,
    });
    res.json(data);
  } catch (err: any) {
    console.error("Error fetching issues:", err.message);
    res.status(err.response?.status ?? 500).json({ error: "Failed to fetch issues" });
  }
});

export default router;
