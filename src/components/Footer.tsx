import StockChart from './StockChart';
import { FiChevronDown, FiChevronUp } from 'react-icons/fi';

interface FooterProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  selectedDep: { code: string; name: string } | null;
}

const Footer = ({ collapsed, setCollapsed, selectedDep }: FooterProps) => {
  return (
    <footer className={`bg-brand-700 border-t border-brand-600 transition-all duration-300 ${collapsed ? 'h-12' : 'h-1/3'}`}>
      <div className="h-full flex flex-col">
        <div className="flex-grow p-4 overflow-hidden">
          {!collapsed && selectedDep ? (
            <StockChart depCode={selectedDep.code} depName={selectedDep.name} />
          ) : !collapsed ? (
            <div className="flex items-center justify-center h-full">
              <p className="text-neutral-400">Cliquez sur un département pour visualiser les données historiques.</p>
            </div>
          ) : null}
        </div>
        <div className="p-2 border-t border-brand-600">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full flex justify-center items-center text-white hover:bg-brand-600 p-1 rounded"
          >
            {collapsed ? <FiChevronUp /> : <FiChevronDown />}
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
