import { Images, MagnifyingGlass, Robot, Upload, Lightning, ShieldCheck } from "@phosphor-icons/react";

const navItems = [
  { id: "gallery", label: "Gallery", icon: Images },
  { id: "generate", label: "Generate", icon: Lightning },
  { id: "research", label: "Research", icon: MagnifyingGlass },
  { id: "decoder", label: "Decoder", icon: ShieldCheck },
];

export default function Sidebar({ activeTab, setActiveTab }) {
  return (
    <>
      {/* Desktop sidebar */}
      <aside
        data-testid="sidebar"
        className="fixed left-0 top-0 h-screen w-[240px] bg-[#050505] border-r border-zinc-800 z-40 hidden md:flex flex-col"
      >
        <div className="p-6 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white rounded-sm flex items-center justify-center">
              <Robot size={18} weight="bold" className="text-black" />
            </div>
            <div>
              <h1
                className="text-sm font-bold tracking-tight text-white"
                style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
              >
                AI PRODUCTS
              </h1>
              <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                Content Platform
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                data-testid={`nav-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-sm transition-colors duration-150 ${
                  isActive
                    ? "bg-white text-black font-medium"
                    : "text-zinc-400 hover:text-white hover:bg-zinc-800/50"
                }`}
              >
                <Icon size={18} weight={isActive ? "bold" : "regular"} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-800">
          <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-600 text-center">
            Powered by OpenAI
          </p>
        </div>
      </aside>

      {/* Mobile bottom bar */}
      <nav
        data-testid="mobile-nav"
        className="fixed bottom-0 left-0 right-0 bg-[#050505] border-t border-zinc-800 z-40 md:hidden flex justify-around py-2"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              data-testid={`mobile-nav-${item.id}`}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-1 px-4 py-1 text-[10px] uppercase tracking-wider ${
                isActive ? "text-white" : "text-zinc-500"
              }`}
            >
              <Icon size={20} weight={isActive ? "bold" : "regular"} />
              {item.label}
            </button>
          );
        })}
      </nav>
    </>
  );
}
