import { MapContainer, TileLayer, Circle, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

// Fix default marker icon issue in bundled Vite apps
const defaultIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

export function MapPreview({
  lat = 23.2599,
  lng = 77.4126,
  area = 'Bhopal',
  city = 'Bhopal',
  height = 'h-64',
  items = [],
}) {
  const center = [lat, lng];

  return (
    <div className={`w-full overflow-hidden rounded-xl border border-[#E4DFD7] ${height} z-0 relative`}>
      <MapContainer
        center={center}
        zoom={items.length > 0 ? 12 : 14}
        scrollWheelZoom={false}
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {items.length > 0 ? (
          items.map((item) => {
            const coords = item.pickupLocation?.approximateLocation?.coordinates;
            if (!coords || coords.length < 2) return null;
            return (
              <Marker
                key={item._id}
                position={[coords[1], coords[0]]}
                icon={defaultIcon}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-[#525B56]">{item.pickupLocation?.area}</p>
                  </div>
                </Popup>
              </Marker>
            );
          })
        ) : (
          <Circle
            center={center}
            radius={450}
            pathOptions={{
              color: '#2F6F5E',
              fillColor: '#2F6F5E',
              fillOpacity: 0.16,
            }}
          >
            <Popup>
              Approximate neighborhood: {area}, {city}
            </Popup>
          </Circle>
        )}
      </MapContainer>
    </div>
  );
}

