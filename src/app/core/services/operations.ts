import {
  Injectable,
  inject,
  Directive,
  Input,
  ElementRef,
  OnDestroy,
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../environment/environment';
import { AuthService } from './auth.service';
@Injectable({ providedIn: 'root' })
export class Operations {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private get headers() {
    return { Authorization: 'Bearer ' + this.auth.getAuthToken() };
  }
  async call<T = any>(
    path: string,
    body?: unknown,
    method = body ? 'POST' : 'GET',
  ) {
    const result = await firstValueFrom(
      this.http.request<{ data: T }>(method, environment.apiBaseUrl + path, {
        headers: this.headers,
        body,
      }),
    );
    return result?.data;
  }
  image(id: string) {
    return this.http.get(environment.apiBaseUrl + '/elections/photos/' + id, {
      headers: this.headers,
      responseType: 'blob',
    });
  }
  async upload(file: File) {
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 5000000
    )
      throw Error('Gunakan JPG, PNG atau WebP maksimal 5 MB.');
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    const ratio = Math.min(1, 600 / Math.max(bitmap.width, bitmap.height));
    canvas.width = bitmap.width * ratio;
    canvas.height = bitmap.height * ratio;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return (
      await this.call<{ id: string }>('/elections/photos', {
        image: canvas.toDataURL('image/jpeg', 0.78),
      })
    ).id;
  }
}
@Directive({ selector: 'img[portraitId]', standalone: true })
export class Portrait implements OnDestroy {
  private ops = inject(Operations);
  private img = inject(ElementRef<HTMLImageElement>);
  private url = '';
  private sub?: import('rxjs').Subscription;
  @Input() set portraitId(id: string) {
    this.ngOnDestroy();
    this.sub = this.ops.image(id).subscribe({
      next: (blob) => {
        this.url = URL.createObjectURL(blob);
        this.img.nativeElement.src = this.url;
      },
      error: () => {
        this.img.nativeElement.alt = 'Foto tidak tersedia';
      },
    });
  }
  ngOnDestroy() {
    this.sub?.unsubscribe();
    if (this.url) URL.revokeObjectURL(this.url);
  }
}
