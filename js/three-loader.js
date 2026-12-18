// Three.js projenin içinden (vendor/) yüklenir; index.html'deki import map
// "three" ve "three/addons/" adlarını vendor/ klasörüne yönlendirir.
// Böylece simülasyon internetsiz de çalışır (yedek demo şartı).
import * as THREE_NS from 'three';
export const THREE = THREE_NS;
