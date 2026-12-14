import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { startAutosave } from "./lib/autosave";
import { startWaveRefresh } from "./lib/waveRefresh";

createRoot(document.getElementById("root")!).render(<App />);

startWaveRefresh();
startAutosave();
