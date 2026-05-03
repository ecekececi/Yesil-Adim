/**
 * components/MapComponent.tsx
 *
 * iOS ve Android için react-native-maps tabanlı harita.
 * Expo, web'de ".web.tsx" dosyasını seçer; mobilde bu dosyayı kullanır.
 */

import React from "react";
import { StyleSheet } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";

interface Coordinate {
  latitude: number;
  longitude: number;
}

interface Props {
  routeCoords: Coordinate[];
  startCoord: Coordinate | null;
  endCoord: Coordinate | null;
  polylineColor?: string;
}

export default function MapComponent({
  routeCoords,
  startCoord,
  endCoord,
  polylineColor = "#007bff",
}: Props) {
  // Haritanın başlangıç bölgesi — rota yoksa Kütahya merkezi
  const initialRegion = {
    latitude: startCoord?.latitude ?? 39.42,
    longitude: startCoord?.longitude ?? 29.98,
    latitudeDelta: 0.12,
    longitudeDelta: 0.12,
  };

  return (
    <MapView
      style={StyleSheet.absoluteFillObject}
      initialRegion={initialRegion}
      showsUserLocation
      showsTraffic
    >
      {startCoord && (
        <Marker coordinate={startCoord} title="Başlangıç" pinColor="#007bff" />
      )}
      {endCoord && (
        <Marker coordinate={endCoord} title="Varış" pinColor="#d93025" />
      )}
      {routeCoords.length > 1 && (
        <Polyline
          coordinates={routeCoords}
          strokeColor={polylineColor}
          strokeWidth={4}
        />
      )}
    </MapView>
  );
}
