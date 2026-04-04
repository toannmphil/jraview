import { Router, Request, Response } from "express";
import jiraClient from "../services/jiraClient.js";
import type { JiraSearchResult, JiraProject, JiraUser } from "../types/jira.js";

const router = Router();

const ISSUE_FIELDS = [
  "summary",
  "status",
  "issuetype",
  "priority",
  "assignee",
  "created",
  "updated",
  "customfield_10014", // Epic Link
  "customfield_10015", // Sprint
  "customfield_10028", // Story points
];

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
router.get("/members", async (req: Request, res: Response) => {
  const project = req.query.project as string;
  if (!project) {
    res.status(400).json({ error: "project query param is required" });
    return;
  }
  try {
    const { data } = await jiraClient.post<JiraSearchResult>("/search", {
      jql: `project = "${project}" AND assignee IS NOT EMPTY`,
      fields: ["assignee"],
      maxResults: 1000,
    });

    const memberMap = new Map<string, JiraUser>();
    for (const issue of data.issues) {
      const assignee = issue.fields.assignee;
      if (assignee && !memberMap.has(assignee.name)) {
        memberMap.set(assignee.name, assignee);
      }
    }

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
      fields: ISSUE_FIELDS,
      maxResults: 200,
    });
    res.json(data);
  } catch (err: any) {
    console.error("Error fetching issues:", err.message);
    res.status(err.response?.status ?? 500).json({ error: "Failed to fetch issues" });
  }
});

// GET /api/jira/project-issues?projectKey=KEY - All issues for PO overview
router.get("/project-issues", async (req: Request, res: Response) => {
  const projectKey = req.query.projectKey as string;
  if (!projectKey) {
    res.status(400).json({ error: "projectKey is required" });
    return;
  }

  try {
    const allIssues: any[] = [];
    let startAt = 0;
    const maxResults = 100;

    while (true) {
      const { data } = await jiraClient.post<JiraSearchResult>("/search", {
        jql: `project = "${projectKey}" ORDER BY issuetype ASC, priority ASC`,
        fields: ISSUE_FIELDS,
        startAt,
        maxResults,
      });
      allIssues.push(...data.issues);
      if (startAt + data.issues.length >= data.total) break;
      startAt += maxResults;
    }

    res.json({ issues: allIssues, total: allIssues.length });
  } catch (err: any) {
    console.error("Error fetching project issues:", err.message);
    res.status(err.response?.status ?? 500).json({ error: "Failed to fetch project issues" });
  }
});

// GET /api/jira/transitions/:issueKey - Available transitions for an issue
router.get("/transitions/:issueKey", async (req: Request, res: Response) => {
  try {
    const { data } = await jiraClient.get(`/issue/${req.params.issueKey}/transitions`);
    res.json(data.transitions);
  } catch (err: any) {
    console.error("Error fetching transitions:", err.message);
    res.status(err.response?.status ?? 500).json({ error: "Failed to fetch transitions" });
  }
});

// POST /api/jira/transitions/:issueKey - Transition an issue to new status
router.post("/transitions/:issueKey", async (req: Request, res: Response) => {
  const { transitionId } = req.body;
  if (!transitionId) {
    res.status(400).json({ error: "transitionId is required" });
    return;
  }

  try {
    await jiraClient.post(`/issue/${req.params.issueKey}/transitions`, {
      transition: { id: transitionId },
    });
    res.json({ success: true });
  } catch (err: any) {
    console.error("Error transitioning issue:", err.message);
    res.status(err.response?.status ?? 500).json({ error: "Failed to transition issue" });
  }
});

// GET /api/jira/issue-types?projectKey=KEY - Get issue types for project
router.get("/issue-types", async (req: Request, res: Response) => {
  const projectKey = req.query.projectKey as string;
  if (!projectKey) {
    res.status(400).json({ error: "projectKey is required" });
    return;
  }
  try {
    const { data } = await jiraClient.get(`/project/${projectKey}`);
    const { data: meta } = await jiraClient.get(
      `/issue/createmeta?projectKeys=${projectKey}&expand=projects.issuetypes`
    );
    const project = meta.projects?.[0];
    res.json(project?.issuetypes ?? []);
  } catch (err: any) {
    console.error("Error fetching issue types:", err.message);
    res.status(err.response?.status ?? 500).json({ error: "Failed to fetch issue types" });
  }
});

// GET /api/jira/priorities - Get available priorities
router.get("/priorities", async (_req: Request, res: Response) => {
  try {
    const { data } = await jiraClient.get("/priority");
    res.json(data);
  } catch (err: any) {
    console.error("Error fetching priorities:", err.message);
    res.status(err.response?.status ?? 500).json({ error: "Failed to fetch priorities" });
  }
});

// POST /api/jira/issues - Create a new issue
router.post("/issues", async (req: Request, res: Response) => {
  const { projectKey, issueTypeId, summary, assignee, priorityId, epicKey } = req.body;
  if (!projectKey || !issueTypeId || !summary) {
    res.status(400).json({ error: "projectKey, issueTypeId, and summary are required" });
    return;
  }

  const fields: any = {
    project: { key: projectKey },
    issuetype: { id: issueTypeId },
    summary,
  };

  if (assignee) fields.assignee = { name: assignee };
  if (priorityId) fields.priority = { id: priorityId };
  if (epicKey) fields.customfield_10014 = epicKey;

  try {
    const { data } = await jiraClient.post("/issue", { fields });
    res.json(data);
  } catch (err: any) {
    console.error("Error creating issue:", err.message, err.response?.data);
    res.status(err.response?.status ?? 500).json({
      error: "Failed to create issue",
      detail: err.response?.data,
    });
  }
});

// PUT /api/jira/issues/:issueKey/assign - Reassign issue
router.put("/issues/:issueKey/assign", async (req: Request, res: Response) => {
  const { assignee } = req.body;
  try {
    await jiraClient.put(`/issue/${req.params.issueKey}`, {
      fields: { assignee: assignee ? { name: assignee } : null },
    });
    res.json({ success: true });
  } catch (err: any) {
    console.error("Error assigning issue:", err.message);
    res.status(err.response?.status ?? 500).json({ error: "Failed to assign issue" });
  }
});

export default router;
