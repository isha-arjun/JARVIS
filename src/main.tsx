import React from "react";
import ReactDOM from "react-dom/client";
import Workbench from "./Workbench";
import AuthGate from "./AuthGate";
import "./style.css";
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthGate><Workbench /></AuthGate>
  </React.StrictMode>
);
