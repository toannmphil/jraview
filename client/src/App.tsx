import { App as AntApp, ConfigProvider } from "antd";
import Layout from "./components/Layout";
import BoardByMember from "./pages/BoardByMember";

export default function App() {
  return (
    <ConfigProvider>
      <AntApp>
        <Layout>
          <BoardByMember />
        </Layout>
      </AntApp>
    </ConfigProvider>
  );
}
