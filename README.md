***Generate Modul untuk Admin dan User***
**Generate modul untuk admin**
ng generate module /admin --routing

**Generate modul untuk user**
ng generate module /user --routing

***Generate Komponen untuk Admin dan User***
**Generate komponen untuk admin**
ng generate component /admin/components/admin-dashboard
ng generate component /admin/components/manage-elections

***Generate Service untuk Admin dan User***
**Generate komponen untuk user**
ng generate component /user/components/user-dashboard
ng generate component /user/components/vote-page

**Generate service untuk admin**
ng generate service /admin/services/admin-data

**Generate service untuk user**
ng generate service /user/services/user-data

***Generate Komponen dan Service di Core & Shared***
**Generate komponen umum di core (navbar, footer, dll.)**
ng generate component /core/components/navbar
ng generate component /core/components/footer
ng generate component /core/components/header

**Generate service umum seperti auth dan api di core**
ng generate service /core/services/auth
ng generate service /core/services/api

**Generate model di core (misalnya untuk data pemilihan)**
ng generate service /core/models/vote
ng generate interface /core/models/auth --type=model

**Generate direktif di shared**
ng generate directive /shared/directives/highlight

***Generate guard untuk routing***
**Generate guard untuk melindungi route admin**
ng generate guard /core/guards/auth 

**Generate guard untuk melindungi route user**
ng generate guard /core/guards/user-auth 
