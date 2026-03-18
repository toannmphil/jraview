import axios from "axios";
import dotenv from "dotenv";

import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

const JIRA_BASE_URL = process.env.JIRA_BASE_URL;
const JIRA_PAT = process.env.JIRA_PAT;

if (!JIRA_BASE_URL || !JIRA_PAT) {
  console.error("Missing JIRA_BASE_URL or JIRA_PAT in .env");
  process.exit(1);
}

const jiraClient = axios.create({
  baseURL: `${JIRA_BASE_URL}/rest/api/2`,
  headers: {
    Authorization: `Bearer ${JIRA_PAT}`,
    "Content-Type": "application/json",
  },
  maxRedirects: 0,
});

export default jiraClient;
