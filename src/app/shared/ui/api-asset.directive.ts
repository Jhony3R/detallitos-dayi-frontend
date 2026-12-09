import { Directive, ElementRef, inject, Input, OnDestroy, Renderer2 } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';

@Directive({
  selector: 'img[apiAssetUrl], a[apiAssetUrl]',
  standalone: true,
})
export class ApiAssetDirective implements OnDestroy {
  private readonly element = inject(ElementRef<HTMLElement>).nativeElement;
  private readonly http = inject(HttpClient);
  private readonly renderer = inject(Renderer2);
  private request?: Subscription;
  private objectUrl: string | null = null;

  @Input()
  set apiAssetUrl(url: string | null | undefined) {
    this.request?.unsubscribe();
    this.liberarObjectUrl();
    this.renderer.removeAttribute(this.element, this.atributoUrl);
    this.renderer.removeAttribute(this.element, 'data-asset-error');

    if (!url) {
      return;
    }

    if (!url.startsWith('/uploads/')) {
      this.renderer.setAttribute(this.element, this.atributoUrl, url);
      return;
    }

    this.request = this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        this.objectUrl = URL.createObjectURL(blob);
        this.renderer.setAttribute(this.element, this.atributoUrl, this.objectUrl);
      },
      error: (error: unknown) => {
        this.renderer.setAttribute(this.element, 'data-asset-error', 'true');
        console.error('No se pudo cargar un recurso multimedia del backend.', error);
      },
    });
  }

  private get atributoUrl(): 'src' | 'href' {
    return this.element.tagName === 'IMG' ? 'src' : 'href';
  }

  private liberarObjectUrl(): void {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
    this.liberarObjectUrl();
  }
}
