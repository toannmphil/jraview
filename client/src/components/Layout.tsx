import { Layout as AntLayout, Menu, Typography, Avatar } from "antd";
import {
  DashboardOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useNavigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";

const { Header, Sider, Content } = AntLayout;
const { Title } = Typography;

interface Props {
  children: ReactNode;
}

export default function Layout({ children }: Props) {
  const navigate = useNavigate();
  const location = useLocation();

  const selectedKey = location.pathname.startsWith("/member")
    ? "/member"
    : location.pathname === "/board"
      ? "/board"
      : "/";

  return (
    <AntLayout style={{ minHeight: "100vh" }}>
      <Sider
        breakpoint="lg"
        collapsedWidth="60"
        style={{ background: "#001529" }}
      >
        <div
          style={{
            padding: "16px",
            textAlign: "center",
            borderBottom: "1px solid rgba(255,255,255,0.1)",
          }}
        >
          <Avatar
            style={{ backgroundColor: "#1677ff" }}
            icon={<DashboardOutlined />}
            size={36}
          />
          <Title
            level={5}
            style={{ color: "#fff", margin: "8px 0 0", fontSize: 14 }}
          >
            JraView
          </Title>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          onClick={({ key }) => navigate(key)}
          items={[
            {
              key: "/",
              icon: <DashboardOutlined />,
              label: "PO Dashboard",
            },
            {
              key: "/member",
              icon: <UserOutlined />,
              label: "Member Board",
            },
            {
              key: "/board",
              icon: <TeamOutlined />,
              label: "Table View",
            },
          ]}
        />
      </Sider>
      <AntLayout>
        <Header
          style={{
            background: "#fff",
            padding: "0 24px",
            display: "flex",
            alignItems: "center",
            borderBottom: "1px solid #f0f0f0",
            boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
          }}
        >
          <Title level={4} style={{ margin: 0 }}>
            {selectedKey === "/"
              ? "Product Owner Dashboard"
              : selectedKey === "/member"
                ? "Member Board"
                : "Table View"}
          </Title>
        </Header>
        <Content style={{ padding: 24, background: "#f5f5f5", overflow: "auto" }}>
          {children}
        </Content>
      </AntLayout>
    </AntLayout>
  );
}
