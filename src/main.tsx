import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { startAutosave } from "./lib/autosave";

createRoot(document.getElementById("root")!).render(<App />);

startAutosave();
