import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import SoulGame from "../app/SoulGame";
import PwaRegister from "../app/PwaRegister";
import "../app/globals.css";
import "../app/visual-v3.css";
import "../app/ui-layout-v4.css";
import "../app/home-scene.css";

const root = document.getElementById("root");

if (!root) {
  throw new Error("Netlify entry point could not find #root.");
}

createRoot(root).render(
  <StrictMode>
    <SoulGame />
    <PwaRegister />
  </StrictMode>,
);
