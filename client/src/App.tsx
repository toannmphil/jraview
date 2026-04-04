import { App as AntApp, ConfigProvider } from "antd";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import PODashboard from "./pages/PODashboard";
import MemberBoard from "./pages/MemberBoard";
import BoardByMember from "./pages/BoardByMember";

export default function App() {
  return (
    <ConfigProvider
      theme={{
        token: {
          borderRadius: 6,
          colorPrimary: "#1677ff",
        },
      }}
    >
      <AntApp>
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<PODashboard />} />
              <Route path="/member" element={<MemberBoard />} />
              <Route path="/board" element={<BoardByMember />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  );
}
