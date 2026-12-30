import { NavLink, Route, Routes } from "react-router-dom";
import { EgyptTrade } from "./pages/EgyptTrade";
import { Home } from "./pages/Home";
import { Mts } from "./pages/Mts";

export function App() {
  return (
    <div className="shell">
      <header className="top">
        <div>
          <p className="eyebrow">Coordinator desk</p>
          <h1>Ops board</h1>
        </div>
      </header>
      <nav className="nav">
        <NavLink to="/" end>
          Home
        </NavLink>
        <NavLink to="/mts">MTS work</NavLink>
        <NavLink to="/egypttrade">EgyptTrade</NavLink>
      </nav>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/mts" element={<Mts />} />
        <Route path="/egypttrade" element={<EgyptTrade />} />
      </Routes>
    </div>
  );
}
