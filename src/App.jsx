import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Activities from "./pages/Activities";
import AccountProfiles from "./pages/AccountProfiles";
import CalendarPage from "./pages/CalendarPage";
import NotesPage from "./pages/NotesPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/atividades" element={<Activities />} />
          <Route path="/contas" element={<AccountProfiles />} />
          <Route path="/calendario" element={<CalendarPage />} />
          <Route path="/notas" element={<NotesPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
