/// <reference types="vite/client" />

// Librerias de mapas que se cargan por <script> en tiempo de ejecucion.
declare const google: any;
declare namespace L { type Map = any; type Marker = any; type LayerGroup = any; type TileLayer = any; type Polyline = any; }
