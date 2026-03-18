import { Layout as AntLayout, Typography } from "antd";
import type { ReactNode } from "react";

const { Header, Content } = AntLayout;
const { Title } = Typography;

interface Props {
  children: ReactNode;
}

export default function Layout({ children }: Props) {
  return (
    <AntLayout style={{ minHeight: "100vh" }}>
      <Header style={{ display: "flex", alignItems: "center" }}>
        <Title level={4} style={{ color: "#fff", margin: 0 }}>
          Jira View
        </Title>
      </Header>
      <Content style={{ padding: 24 }}>{children}</Content>
    </AntLayout>
  );
}
