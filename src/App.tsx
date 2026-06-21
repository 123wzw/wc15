import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Lobby } from "@/pages/Lobby";
import { GameRoom } from "@/pages/GameRoom";
import { Replay } from "@/pages/Replay";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Lobby />} />
        <Route path="/game/:roomId" element={<GameRoom />} />
        <Route path="/replay/:recordId" element={<Replay />} />
      </Routes>
    </Router>
  );
}
