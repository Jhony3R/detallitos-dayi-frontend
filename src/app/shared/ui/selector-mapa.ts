import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, ViewChild } from '@angular/core';
import * as L from 'leaflet';

@Component({ selector: 'app-selector-mapa', standalone: true, template: `<div #mapa class="h-64 w-full rounded-xl border border-borde-suave"></div><p class="mt-1 text-xs text-tenue">Haz clic en el mapa para marcar la ubicación. Las coordenadas se guardan automáticamente.</p>` })
export class SelectorMapa implements AfterViewInit, OnChanges, OnDestroy {
  @Input() latitud: number | null = null;
  @Input() longitud: number | null = null;
  @Output() coordenadas = new EventEmitter<{ latitud: number; longitud: number }>();
  @ViewChild('mapa') private contenedor!: ElementRef<HTMLDivElement>;
  private mapa?: L.Map;
  private marcador?: L.CircleMarker;
  private listo = false;

  ngAfterViewInit(): void {
    const centro: L.LatLngExpression = this.latitud != null && this.longitud != null ? [this.latitud, this.longitud] : [-13.16, -74.22];
    this.mapa = L.map(this.contenedor.nativeElement).setView(centro, this.latitud != null ? 16 : 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(this.mapa);
    this.mapa.on('click', (event: L.LeafletMouseEvent) => this.seleccionar(event.latlng.lat, event.latlng.lng));
    if (this.latitud != null && this.longitud != null) this.marcar(this.latitud, this.longitud);
    this.listo = true;
    setTimeout(() => this.mapa?.invalidateSize(), 0);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.listo || (!changes['latitud'] && !changes['longitud'])) return;
    if (this.latitud == null || this.longitud == null) {
      this.marcador?.remove();
      this.marcador = undefined;
      this.mapa?.setView([-13.16, -74.22], 12);
      return;
    }
    this.marcar(this.latitud, this.longitud);
  }

  ngOnDestroy(): void { this.mapa?.remove(); }
  private seleccionar(latitud: number, longitud: number): void { this.marcar(latitud, longitud); this.coordenadas.emit({ latitud, longitud }); }
  private marcar(latitud: number, longitud: number): void {
    if (!this.mapa) return;
    if (!this.marcador) this.marcador = L.circleMarker([latitud, longitud], { radius: 9, color: '#7c2d12', fillColor: '#ea580c', fillOpacity: 0.9 }).addTo(this.mapa);
    else this.marcador.setLatLng([latitud, longitud]);
    this.mapa.setView([latitud, longitud], Math.max(this.mapa.getZoom(), 15));
  }
}
