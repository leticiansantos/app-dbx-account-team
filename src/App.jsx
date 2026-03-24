import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import AccountProfiles from "./pages/AccountProfiles";
import Territory from "./pages/Territory";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/contas" element={<AccountProfiles />} />
          <Route path="/territorio" element={<Territory />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
