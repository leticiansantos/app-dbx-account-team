import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import AccountProfiles from "./pages/AccountProfiles";
import Territory from "./pages/Territory";
import AutoSummaries from "./pages/AutoSummaries";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/contas" element={<AccountProfiles />} />
          <Route path="/reunioes" element={<Territory />} />
          <Route path="/transcricao" element={<AutoSummaries />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
