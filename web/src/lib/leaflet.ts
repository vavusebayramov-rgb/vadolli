import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// leaflet.markercluster qlobal `L` gözləyir: o, bu moduldan sonra yüklənməlidir (MapView-də idxal sırası).
(window as unknown as { L: typeof L }).L = L;
export default L;
