import { Injectable, ApplicationRef, Injector, ComponentRef, ViewContainerRef } from '@angular/core';
import { NotificationComponent } from '../components/notification/notification.component';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private notifications: ComponentRef<NotificationComponent>[] = [];

  constructor(
    private appRef: ApplicationRef,
    private injector: Injector,
    private viewContainerRef: ViewContainerRef // Inject ViewContainerRef here
  ) {}

  show(message: string, type: 'success' | 'error' | 'warning' = 'success'): void {
    // Directly create the component using ViewContainerRef
    const componentRef = this.viewContainerRef.createComponent(NotificationComponent, {
      injector: this.injector
    });

    componentRef.instance.message = message;
    componentRef.instance.type = type;
    componentRef.instance.close.subscribe(() => this.removeNotification(componentRef));

    // Append the component to the DOM
    const domElem = componentRef.location.nativeElement;
    document.body.appendChild(domElem);

    // Attach the view to the application reference
    this.appRef.attachView(componentRef.hostView);
    this.notifications.push(componentRef);

    // Auto-remove notification after 3 seconds
    setTimeout(() => {
      this.removeNotification(componentRef);
    }, 3000);
  }

  private removeNotification(componentRef: ComponentRef<NotificationComponent>): void {
    const index = this.notifications.indexOf(componentRef);
    if (index > -1) {
      this.appRef.detachView(componentRef.hostView);
      componentRef.destroy();
      this.notifications.splice(index, 1);
    }
  }

  success(message: string): void {
    this.show(message, 'success');
  }

  error(message: string): void {
    this.show(message, 'error');
  }

  warning(message: string): void {
    this.show(message, 'warning');
  }
}
