# 💄 Belleza de Alhelí

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-16.0-black?style=for-the-badge&logo=next.js)
![React](https://img.shields.io/badge/React-19.2-blue?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)
![Firebase](https://img.shields.io/badge/Firebase-11.9-orange?style=for-the-badge&logo=firebase)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38bdf8?style=for-the-badge&logo=tailwind-css)

**Tu destino para productos de belleza de alta calidad**

[Demo](#) · [Reportar Bug](https://github.com/tu-repo/issues) · [Solicitar Feature](https://github.com/tu-repo/issues)

</div>

---

## 📋 Tabla de Contenidos

- [Acerca del Proyecto](#-acerca-del-proyecto)
- [Stack Tecnológico](#-stack-tecnológico)
- [Características](#-características)
- [Capturas de Pantalla](#-capturas-de-pantalla)
- [Instalación](#-instalación)
- [Configuración](#-configuración)
- [Scripts Disponibles](#-scripts-disponibles)
- [Estructura del Proyecto](#-estructura-del-proyecto)
- [Deployment](#-deployment)
- [Roadmap](#-roadmap)
- [Contribuir](#-contribuir)
- [Licencia](#-licencia)
- [Contacto](#-contacto)

---

## 🌟 Acerca del Proyecto

**Belleza de Alhelí** es una plataforma de e-commerce moderna y completa especializada en productos de maquillaje y belleza. Diseñada con las últimas tecnologías web, ofrece una experiencia de compra fluida tanto para clientes como para administradores.

### ¿Por qué Belleza de Alhelí?

- ✨ **Experiencia de Usuario Premium**: Diseño moderno y responsivo que se adapta a cualquier dispositivo
- 🔐 **Seguridad Garantizada**: Autenticación robusta con Firebase y políticas de contraseñas estrictas
- 💳 **Pagos Integrados**: Integración con Mercado Pago para pagos seguros
- 📧 **Notificaciones Automáticas**: Sistema de emails transaccionales con SendGrid
- 📊 **Panel Admin Completo**: Gestión integral de productos, ventas, clientes y más
- 🎨 **Personalización Total**: Gestor de apariencia para controlar colores, logo y carousel

---

## 🛠 Stack Tecnológico

### Frontend

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router)
- **UI Library**: [React 19](https://react.dev/)
- **Language**: [TypeScript 5](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS 3.4](https://tailwindcss.com/)
- **Components**: [Shadcn/ui](https://ui.shadcn.com/) + [Radix UI](https://www.radix-ui.com/)
- **Icons**: [Lucide React](https://lucide.dev/) + [React Icons](https://react-icons.github.io/react-icons/)
- **State Management**: React Context API
- **Forms**: [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/)

### Backend & Database

- **Database**: [Firebase Firestore](https://firebase.google.com/docs/firestore) (NoSQL)
- **Authentication**: [Firebase Auth](https://firebase.google.com/docs/auth)
- **Storage**: [Firebase Storage](https://firebase.google.com/docs/storage)
- **API Routes**: Next.js API Routes (Server-Side)
- **Admin SDK**: [Firebase Admin](https://firebase.google.com/docs/admin/setup)

### Servicios Externos

- **Payments**: [Mercado Pago SDK](https://www.mercadopago.com.ar/developers)
- **Email**: [SendGrid](https://sendgrid.com/)
- **AI**: [Google Genkit](https://firebase.google.com/docs/genkit) (para descripciones de productos)

### DevOps & Deployment

- **Hosting**: [Vercel](https://vercel.com/) (recomendado)
- **Version Control**: Git
- **Package Manager**: npm

---

## ✨ Características

### 🛍️ **Para Clientes**

#### Catálogo de Productos

- 📦 Búsqueda y filtrado avanzado por categorías, marcas y precios
- 🏷️ Sistema de etiquetas (nuevo, oferta, agotado)
- ⭐ Productos destacados y nuevos lanzamientos
- 💰 Promociones y cupones de descuento
- ❤️ Lista de favoritos

#### Proceso de Compra

- 🛒 Carrito de compras persistente
- 💳 Pago seguro con Mercado Pago (tarjetas, débito, efectivo)
- 📍 Gestión de direcciones de envío
- 📧 Confirmación por email automática
- 📦 Seguimiento de pedidos en tiempo real

#### Cuenta de Usuario

- 👤 Perfil personalizable con datos personales
- 📜 Historial completo de pedidos
- ❤️ Lista de productos favoritos guardados
- 🔐 Autenticación segura con política de contraseñas robusta
- 🌓 Modo oscuro/claro

### 👨‍💼 **Para Administradores**

#### Dashboard Central

- 📊 KPIs en tiempo real (ventas semanales, nuevos clientes, pedidos)
- 📈 Productos más vendidos
- 🎫 Promociones activas
- 🔔 Notificaciones de nuevos pedidos y usuarios

#### Gestión de Productos

- ➕ CRUD completo de productos
- 🖼️ Subida de imágenes con preview
- 🏷️ Gestión de categorías y marcas
- 📝 Generación de descripciones con IA
- 💰 Control de precios y stock
- ✅ Activación/desactivación de productos

#### Gestión de Ventas

- 📦 Panel de pedidos con filtros por estado
- 🔄 Actualización de estados (pendiente → preparando → enviado → entregado)
- 📧 Emails automáticos de seguimiento
- 🔢 Gestión de números de seguimiento
- 💵 Detalles completos de cada pedido

#### Gestión de Clientes

- 👥 Lista completa de usuarios registrados
- 📊 Información detallada de cada cliente
- 🛒 Historial de compras por cliente
- 👑 Sistema de roles (cliente/admin)
- 📧 Emails de los clientes

#### Marketing

- 🎫 Sistema de cupones y promociones
- 💯 Descuentos por porcentaje o monto fijo
- ⏰ Validez temporal de promociones
- 📊 Seguimiento de uso de cupones

#### Personalización

- 🎨 Editor de apariencia (colores primario/secundario)
- 🖼️ Gestión de carousel de inicio
- 🏷️ Control de logo y favicon
- 📧 Templates de email personalizables
- ✉️ Activación/desactivación de notificaciones

### 🔐 **Seguridad**

- **Autenticación**: Firebase Authentication con verificación de email
- **Políticas de Contraseña**:
  - ✅ Mínimo 6 caracteres, máximo 10
  - ✅ Al menos 1 mayúscula
  - ✅ Al menos 1 minúscula
  - ✅ Al menos 1 número
  - ✅ Al menos 1 carácter especial
- **Roles y Permisos**: Sistema de roles admin/cliente
- **Validación de RUT**: Verificación de dígito verificador para usuarios chilenos
- **Firestore Security Rules**: Reglas de seguridad estrictas
- **Webhooks Seguros**: Verificación de integridad de pagos

### 📧 **Sistema de Emails**

Emails transaccionales automáticos:

- ✉️ **Confirmación de pedido**: Enviado al completar la compra
- 📦 **Pedido en preparación**: Al cambiar estado a "preparando"
- 🚚 **Pedido enviado**: Con número de seguimiento
- ✅ **Pedido entregado**: Confirmación de entrega + link a redes sociales
- ❌ **Pedido cancelado**: Notificación de cancelación

---

## 📸 Capturas de Pantalla

### 🏠 **Homepage**

<details>
<summary>Ver captura</summary>

- Hero carousel con productos destacados
- Nuevos lanzamientos
- Ofertas del día
- Footer con links y redes sociales

</details>

### 🛍️ **Tienda**

<details>
<summary>Ver captura</summary>

- Catálogo de productos con filtros
- Búsqueda en tiempo real
- Grid responsive
- Cards de productos con efecto hover

</details>

### 📊 **Panel Admin**

<details>
<summary>Ver captura</summary>

- Dashboard con KPIs
- Sidebar de navegación
- Gestión de productos
- Panel de ventas

</details>

## 📞 Contacto

**Belleza de Alhelí**

- 📧 Email: soportebellezaalheli@gmail.com
- 📱 Instagram: [@bellezadealheli](https://instagram.com/bellezadealheli)
- 🌐 Website: [bellezadealheli.com](#)
# belleza-de-alheli
# belleza-de-alheli
