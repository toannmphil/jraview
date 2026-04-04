export interface JiraUser {
  key: string;
  name: string;
  displayName: string;
  emailAddress?: string;
  avatarUrls?: Record<string, string>;
  active: boolean;
}

export interface JiraIssue {
  id: string;
  key: string;
  fields: {
    summary: string;
    status: {
      id: string;
      name: string;
      statusCategory: {
        id: number;
        key: string;
        name: string;
        colorName: string;
      };
    };
    issuetype: {
      id: string;
      name: string;
      iconUrl: string;
    };
    priority: {
      id: string;
      name: string;
      iconUrl: string;
    };
    assignee: JiraUser | null;
    created: string;
    updated: string;
    customfield_10014?: string; // Epic Link
    customfield_10015?: string; // Sprint
    customfield_10028?: number; // Story points
  };
}

export interface JiraProject {
  id: string;
  key: string;
  name: string;
  avatarUrls?: Record<string, string>;
}

export interface JiraSearchResult {
  startAt: number;
  maxResults: number;
  total: number;
  issues: JiraIssue[];
}

export interface JiraTransition {
  id: string;
  name: string;
  to: {
    id: string;
    name: string;
    statusCategory: {
      id: number;
      key: string;
      name: string;
      colorName: string;
    };
  };
}

export interface JiraIssueType {
  id: string;
  name: string;
  iconUrl?: string;
  subtask: boolean;
}

export interface JiraPriority {
  id: string;
  name: string;
  iconUrl: string;
}

export interface CreateIssuePayload {
  projectKey: string;
  issueTypeId: string;
  summary: string;
  assignee?: string;
  priorityId?: string;
  epicKey?: string;
}

export interface CreateIssueResult {
  id: string;
  key: string;
  self: string;
}

// Status categories for grouping
export type StatusCategoryKey = "new" | "indeterminate" | "done";

export interface MemberWorkload {
  member: JiraUser;
  issues: JiraIssue[];
  todoCount: number;
  inProgressCount: number;
  doneCount: number;
  totalCount: number;
}
