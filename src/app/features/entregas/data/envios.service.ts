import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
export interface OrigenEnvio { latitud: number; longitud: number; }
export interface TarifaEnvio { idTarifaEnvio: number; distanciaMinKm: number; distanciaMaxKm: number; costo: number; activo: boolean; }
export interface TarifaEnvioRequest { distanciaMinKm: number; distanciaMaxKm: number; costo: number; }
@Injectable({ providedIn: 'root' })
export class EnviosService {
  private http=inject(HttpClient); private base='/api/envios/configuracion';
  origen():Observable<OrigenEnvio>{return this.http.get<OrigenEnvio>(`${this.base}/origen`)}
  guardarOrigen(dto:OrigenEnvio):Observable<OrigenEnvio>{return this.http.put<OrigenEnvio>(`${this.base}/origen`,dto)}
  tarifas():Observable<TarifaEnvio[]>{return this.http.get<TarifaEnvio[]>(`${this.base}/tarifas`)}
  crearTarifa(dto:TarifaEnvioRequest):Observable<TarifaEnvio>{return this.http.post<TarifaEnvio>(`${this.base}/tarifas`,dto)}
  actualizarTarifa(id:number,dto:TarifaEnvioRequest):Observable<TarifaEnvio>{return this.http.put<TarifaEnvio>(`${this.base}/tarifas/${id}`,dto)}
  desactivarTarifa(id:number):Observable<void>{return this.http.delete<void>(`${this.base}/tarifas/${id}`)}
  verificarDireccion(id:number,distrito:string,latitud:number,longitud:number):Observable<unknown>{return this.http.put(`${this.base}/direcciones/${id}/verificar`,{distrito,latitud,longitud})}
}
