import type { MapLayer } from '../types/map';
import { FiActivity, FiBarChart2, FiShield, FiTruck, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import InsightCard from './InsightCard';

interface LeftSidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  activeLayer: MapLayer;
  setActiveLayer: (layer: MapLayer) => void;
  setPreviewLayer: (layer: MapLayer | null) => void;
  selectedDep: { code: string; name: string } | null;
  fluData: any;
  pressureData: any;
  stockData: any;
  vaccinationData: any;
}

const LeftSidebar = ({ collapsed, setCollapsed, activeLayer, setActiveLayer, setPreviewLayer, selectedDep, fluData, pressureData, stockData, vaccinationData }: LeftSidebarProps) => {
  const getKpi = (layer: MapLayer) => {
    if (!selectedDep || !fluData || !pressureData || !stockData || !vaccinationData) {
      return { value: 'N/A', unit: '', color: 'bg-brand-600' };
    }
    const depCode = selectedDep.code;
    let value: number | string = 'N/A';
    let color = 'bg-brand-600';
    let unit = '';

    switch (layer) {
      case 'flu':
        if (fluData[depCode]) {
          const numValue = parseFloat(fluData[depCode].activity_index.toFixed(1));
          value = numValue.toString();
          unit = '/ 100';
          color = numValue > 60 ? 'bg-status-danger' : numValue > 30 ? 'bg-status-warning' : 'bg-status-success';
        }
        break;
      case 'pressure':
        if (pressureData[depCode]) {
          const numValue = parseFloat(pressureData[depCode].ias.toFixed(1));
          value = numValue.toString();
          unit = '%';
          color = numValue > 60 ? 'bg-status-danger' : numValue > 30 ? 'bg-status-warning' : 'bg-status-success';
        }
        break;
      case 'stock':
        if (stockData[depCode]) {
          value = stockData[depCode].stock.toLocaleString();
          unit = 'doses';
          const daysOfCover = stockData[depCode].stock > 0 && stockData[depCode].distributed > 0 ? (stockData[depCode].stock / (stockData[depCode].distributed / 90)) : 0;
          color = daysOfCover < 7 ? 'bg-status-danger' : daysOfCover < 30 ? 'bg-status-warning' : 'bg-status-success';
        }
        break;
      case 'actes':
        if (stockData[depCode]) {
          value = stockData[depCode].acts.toLocaleString();
          unit = 'actes';
          color = 'bg-status-info';
        }
        break;
    }
    return { value, unit, color };
  };

  const layers = [
    { id: 'flu', name: 'Activité Grippale', icon: <FiActivity /> },
    { id: 'pressure', name: 'Pression Hospitalière', icon: <FiBarChart2 /> },
    { id: 'stock', name: 'Stock de Vaccins', icon: <FiTruck /> },
    { id: 'actes', name: 'Actes de Vaccination', icon: <FiShield /> },
  ];

  return (
    <aside className={`bg-brand-700 border-r border-brand-600 flex flex-col transition-all duration-300 ${collapsed ? 'w-12' : 'w-80'}`}>
      <div className="flex-grow p-4 overflow-y-auto">
        {!collapsed && selectedDep ? (
          <div className="flex flex-col space-y-4">
            <h2 className="text-2xl font-bold text-white">{selectedDep.name} ({selectedDep.code})</h2>
            <div className="grid grid-cols-2 gap-2">
              {layers.map((layer) => {
                const kpi = getKpi(layer.id as MapLayer);
                return (
                  <button
                    key={layer.id}
                    onClick={() => setActiveLayer(layer.id as MapLayer)}
                    onMouseEnter={() => setPreviewLayer(layer.id as MapLayer)}
                    onMouseLeave={() => setPreviewLayer(null)}
                    className={`p-3 rounded-lg transition-colors duration-200 flex flex-col items-start space-y-1 ${activeLayer === layer.id ? 'ring-2 ring-white' : ''} ${kpi.color} hover:opacity-80`}>
                    <div className="flex items-center space-x-2 text-sm opacity-80">
                      {layer.icon}
                      <span>{layer.name}</span>
                    </div>
                    <div className="text-xl font-bold">
                      <span>{kpi.value}</span>
                      <span className="text-sm ml-1 opacity-80">{kpi.unit}</span>
                    </div>
                  </button>
                );
              })}
            </div>
            <InsightCard 
              selectedDep={selectedDep}
              fluData={fluData}
              pressureData={pressureData}
              stockData={stockData}
              vaccinationData={vaccinationData}
            />
          </div>
        ) : !collapsed ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-neutral-400 text-center">Cliquez sur un département pour afficher les KPIs.</p>
          </div>
        ) : null}
      </div>
      <div className="p-2 border-t border-brand-600">
        <button onClick={() => setCollapsed(!collapsed)} className="w-full flex justify-center items-center text-white hover:bg-brand-600 p-1 rounded">
          {collapsed ? <FiChevronRight /> : <FiChevronLeft />}
        </button>
      </div>
    </aside>
  );
};

export default LeftSidebar;
