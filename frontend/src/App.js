import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import Sidebar from "@/components/Sidebar";
import Gallery from "@/pages/Gallery";
import Generate from "@/pages/Generate";
import Research from "@/pages/Research";
import Decoder from "@/pages/Decoder";
import { useState } from "react";

function App() {
  const [activeTab, setActiveTab] = useState("gallery");

  const renderPage = () => {
    switch (activeTab) {
      case "gallery": return <Gallery />;
      case "generate": return <Generate />;
      case "research": return <Research />;
      case "decoder": return <Decoder />;
      default: return <Gallery />;
    }
  };

  return (
    <div className="app-layout" data-testid="app-layout">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="main-content">
        {renderPage()}
      </main>
      <Toaster position="bottom-right" theme="dark" />
    </div>
  );
}

export default App;
