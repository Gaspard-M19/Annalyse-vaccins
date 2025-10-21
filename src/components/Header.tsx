import { Search } from 'lucide-react';

interface HeaderProps {
  onOpenDashboard?: () => void;
}

const Header = ({ onOpenDashboard }: HeaderProps) => {
  return (
    <header className="flex items-center justify-between border-b border-brand-600 bg-brand-900 p-2">
      <div className="flex items-center">
        <div className="mr-4 flex items-center">
          <div className="mr-1.5 h-3 w-3 rounded-full bg-status-danger"></div>
          <div className="mr-1.5 h-3 w-3 rounded-full bg-status-warning"></div>
          <div className="h-3 w-3 rounded-full bg-status-success"></div>
        </div>
        <h1 className="text-2xl font-bold text-white">
          Senti<span className="text-status-danger">Vac</span>
        </h1>
      </div>
      <div className="mx-8 flex-grow">
        <div className="rounded-md bg-brand-800 p-2 text-center text-sm text-status-warning">
          <span className="mr-2">&#9888;</span>
          Alerte: Risque critique a Clermont-Ferrand. Pharmacies en tension.
        </div>
      </div>
      <div className="flex items-center text-sm text-neutral-300">
        <span>Mode Citoyen</span>
        <Search className="ml-2 h-5 w-5" />
        {onOpenDashboard && (
          <button
            type="button"
            onClick={onOpenDashboard}
            className="ml-4 rounded-md border border-status-warning px-3 py-1 text-xs font-semibold text-status-warning transition hover:bg-status-warning/10 focus:outline-none focus:ring-2 focus:ring-status-warning/70"
          >
            Dashboard IA
          </button>
        )}
      </div>
    </header>
  );
};

export default Header;

