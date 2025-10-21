import { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, GeoJSON } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { Layer } from 'leaflet';
import type { MapLayer } from '../types/map';
import { hospitalPressureData, vaccineStockData } from '../data/mockData';
import { PALETTE } from '../theme/palette';

const GEOJSON_URL = 'https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/departements.geojson';

interface MapProps {
  activeLayer: MapLayer;
  predictionDay: number;
  setSelectedDep: (dep: { code: string; name: string } | null) => void;
  fluData: any;
  vaccinationData: any;
}

const Map = ({ activeLayer, predictionDay, setSelectedDep, fluData, vaccinationData }: MapProps) => {
  const [geoJsonData, setGeoJsonData] = useState<any | null>(null);

  useEffect(() => {
    fetch(GEOJSON_URL)
      .then(response => response.json())
      .then(data => setGeoJsonData(data));
  }, []);

  const getStyle = (feature: any) => {
    const code = feature.properties.code;
    let fillColor: string = PALETTE.map.defaultFill;

    const predictionMultiplier = 1 + (predictionDay / 7) * 0.5;

    switch (activeLayer) {
      case 'flu':
        if (fluData && fluData[code]) {
          const value = fluData[code].activity_index * predictionMultiplier;
          fillColor = value > 60 ? PALETTE.status.danger : value > 30 ? PALETTE.status.warning : PALETTE.status.success;
        }
        break;
      case 'vaccination':
        if (vaccinationData && vaccinationData[code]) {
          const value = vaccinationData[code].adults * predictionMultiplier;
          fillColor = value > 75 ? PALETTE.status.success : value > 50 ? PALETTE.status.warning : PALETTE.status.danger;
        }
        break;
      case 'pressure':
        if (hospitalPressureData[code]) {
          const value = hospitalPressureData[code].ias * predictionMultiplier;
          fillColor = value > 60 ? PALETTE.status.danger : value > 30 ? PALETTE.status.warning : PALETTE.status.success;
        }
        break;
      case 'stock':
        if (vaccineStockData[code]) {
          const stock = vaccineStockData[code].stock;
          const distributed = vaccineStockData[code].distributed;
          const daysOfCover = stock > 0 && distributed > 0 ? (stock / (distributed / 90)) : 0;
          fillColor = daysOfCover < 7 ? PALETTE.status.danger : daysOfCover < 30 ? PALETTE.status.warning : PALETTE.status.success;
        }
        break;
      case 'actes':
        if (vaccineStockData[code]) {
          const acts = vaccineStockData[code].acts;
          fillColor = acts > 30000 ? PALETTE.status.success : acts > 10000 ? PALETTE.status.warning : PALETTE.status.danger;
        }
        break;
    }

    return {
      fillColor,
      weight: 1,
      opacity: 1,
      color: PALETTE.map.border,
      fillOpacity: 0.7
    };
  };

  const onEachFeature = (feature: any, layer: Layer) => {
    const code = feature.properties.code;
    const name = feature.properties.nom;
    let popupContent = `<div class="font-sans text-gray-800"><b>${name} (${code})</b><br/>Données non disponibles</div>`;

    const predictionMultiplier = 1 + (predictionDay / 7) * 0.5;

    switch (activeLayer) {
      case 'flu': {
        const flu = fluData?.[code];
        if (flu) {
          const predictedIndex = (flu.activity_index * predictionMultiplier).toFixed(1);
          popupContent = `<div class="font-sans text-gray-800"><b>${name} (${code})</b><br/>Indice d'activité (J+${predictionDay}): ${predictedIndex}/100k<br/>Tendance: ${flu.trend}</div>`;
        }
        break;
      }
      case 'vaccination': {
        const vac = vaccinationData?.[code];
        if (vac) {
          const predictedCoverage = (vac.adults + predictionDay * 0.5).toFixed(1);
          popupContent = `<div class="font-sans text-gray-800"><b>${name} (${code})</b><br/>Couverture Adultes (J+${predictionDay}): ${predictedCoverage}%<br/>Couverture Adolescents: ${vac.adolescents}%</div>`;
        }
        break;
      }
      case 'pressure': {
        const pressure = hospitalPressureData[code];
        if (pressure) {
          const predictedIas = (pressure.ias * predictionMultiplier);
          let iasLevel = 'Normal';
          if (predictedIas > 80) iasLevel = 'Critique';
          else if (predictedIas > 65) iasLevel = 'Élevé';
          else if (predictedIas > 50) iasLevel = 'Sous tension';
          popupContent = `<div class="font-sans text-gray-800"><b>${name} (${code})</b><br/>IAS: ${predictedIas.toFixed(1)} (${iasLevel})<br/>Tendance (7j): ${pressure.trend}%</div>`;
        }
        break;
      }
      case 'stock': {
        const stockInfo = vaccineStockData[code];
        if (stockInfo) {
          const dailyDemand = stockInfo.acts / 7;
          const daysOfCover = dailyDemand > 0 ? stockInfo.stock / dailyDemand : 100;
          let stockLevel = 'OK';
          if (daysOfCover < 2) stockLevel = 'Risque de rupture 48h';
          else if (daysOfCover < 4) stockLevel = 'Stock faible';

          popupContent = `<div class="font-sans text-gray-800"><b>${name} (${code})</b><br/>Doses distribuées (Sxx): ${stockInfo.distributed.toLocaleString()}<br/>Actes (Sxx): ${stockInfo.acts.toLocaleString()}<br/>Stock estimé: ${stockInfo.stock.toLocaleString()}<br/>Jours de couverture: ${daysOfCover.toFixed(1)} (${stockLevel})</div>`;
        }
        break;
      }
    }

    layer.bindPopup(popupContent);

    layer.on({
      mouseover: (e: any) => e.target.setStyle({ weight: 3, fillOpacity: 0.9 }),
      mouseout:  (e: any) => e.target.setStyle({ weight: 1, fillOpacity: 0.7 }),
      click: () => setSelectedDep({ code: feature.properties.code, name: feature.properties.nom }),
    });
  };

  const geoJsonKey = useMemo(() => `${activeLayer}-${Date.now()}`, [activeLayer]);

  return (
    <main className="flex-grow relative bg-gray-800">
      {geoJsonData && (
        <MapContainer center={[46.8566, 2.3522]} zoom={6} style={{ height: '100%', width: '100%' }} zoomControl={false}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
          <GeoJSON key={geoJsonKey} data={geoJsonData} style={getStyle} onEachFeature={onEachFeature} />
        </MapContainer>
      )}
    </main>
  );
};

export default Map;
