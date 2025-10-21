import { FiChevronRight, FiChevronLeft } from 'react-icons/fi';

interface RightSidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
}

const RightSidebar = ({ collapsed, setCollapsed }: RightSidebarProps) => {
  return (
    <aside className={`bg-brand-700 border-l border-brand-600 flex flex-col transition-all duration-300 ${collapsed ? 'w-12' : 'w-80'}`}>
      <div className="flex-grow p-4 overflow-y-auto">
        {!collapsed && (
          <div className="flex flex-col space-y-4">
            <h2 className="text-xl font-bold text-white text-center">Contribuez au suivi des flux</h2>
            <div className="bg-brand-800 p-4 rounded-lg border border-brand-600 flex flex-col space-y-3">
              <h3 className="font-semibold text-white">Vous êtes pharmacien.ne</h3>
              <p className="text-sm text-neutral-300">Ajouter des données sur le stock de votre pharmacie.</p>
              <button className="w-full bg-brand-500 text-white py-1.5 rounded-md text-sm font-semibold hover:bg-brand-600 transition-colors">
                Contribuer
              </button>
            </div>
            <div className="bg-brand-800 p-4 rounded-lg border border-brand-600 flex flex-col space-y-3">
              <h3 className="font-semibold text-white">Vous êtes citoyen.ne</h3>
              <p className="text-sm text-neutral-300">Ajouter un acte de vaccin ou une manifestation de grippe.</p>
              <button className="w-full bg-brand-500 text-white py-1.5 rounded-md text-sm font-semibold hover:bg-brand-600 transition-colors">
                Contribuer
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="p-2 border-t border-brand-600">
        <button onClick={() => setCollapsed(!collapsed)} className="w-full flex justify-center items-center text-white hover:bg-brand-600 p-1 rounded">
          {collapsed ? <FiChevronLeft /> : <FiChevronRight />}
        </button>
      </div>
    </aside>
  );
};

export default RightSidebar;
