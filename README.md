# 📚 MerceBiblio - Gestor de Biblioteca Personal

Una aplicación web moderna para gestionar tu biblioteca personal, construida con HTML, CSS, JavaScript vanilla y Firebase.

## ✨ Características

- ✅ **Agregar/Editar/Eliminar libros** - Gestión completa de tu colección
- 🔍 **Búsqueda por ISBN** - Integración con OpenLibrary API para autocompletar datos
- 🏷️ **Filtrado avanzado** - Por género, autor y estado de lectura
- 🔎 **Buscar libros** - Busca por título y autor en tiempo real
- ⭐ **Calificaciones** - Califica los libros que has leído (1-5 estrellas)
- 📝 **Notas personales** - Guarda tus impresiones y reflexiones
- 💾 **Sincronización en la nube** - Almacenamiento en Firebase Firestore
- 📱 **Responsive Design** - Funciona perfectamente en móvil, tablet y desktop
- 🚀 **Despliegue automático** - GitHub Actions deploy a GitHub Pages

## 🛠️ Tecnologías Utilizadas

- **Frontend**: HTML5, CSS3 (Grid + Flexbox), JavaScript ES6+
- **Base de datos**: Firebase Firestore
- **API Externa**: OpenLibrary API (búsqueda por ISBN)
- **Hosting**: GitHub Pages
- **CI/CD**: GitHub Actions

## 📋 Requisitos Previos

- Cuenta de GitHub (para alojar el repositorio y usar GitHub Pages)
- Cuenta de Firebase (gratuita)
- Navegador web moderno

## 🚀 Guía de Instalación

### 1. Crear un Proyecto en Firebase

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Haz clic en "Add project"
3. Completa el formulario:
   - Nombre del proyecto: `MerceBiblio`
   - Acepta los términos
   - Selecciona la configuración de Google Analytics (opcional)
4. Espera a que se cree el proyecto

### 2. Configurar Firestore

1. En la consola de Firebase, ve a **Firestore Database**
2. Haz clic en **Create Database**
3. Selecciona:
   - Ubicación: La más cercana a tu región
   - Modo de inicio: **Modo de prueba** (para desarrollo) o **Modo de producción** (con reglas de seguridad)
4. Haz clic en **Create**

**Reglas de Seguridad (importante):**

Si usas **modo de producción**, reemplaza las reglas con:

```firestore
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Solo el propietario puede acceder a sus libros
    match /books/{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### 3. Obtener Configuración de Firebase

1. En la consola de Firebase, ve a **Settings** (engranaje) → **Project Settings**
2. Desplázate hasta **Your apps**
3. Haz clic en el icono de web `</>`
4. Copia la configuración que aparece:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### 4. Configurar la Aplicación

1. Abre `js/firebase.js`
2. Reemplaza los valores TODO con tu configuración de Firebase:

```javascript
const firebaseConfig = {
    apiKey: "TU_API_KEY",
    authDomain: "TU_AUTH_DOMAIN",
    projectId: "TU_PROJECT_ID",
    storageBucket: "TU_STORAGE_BUCKET",
    messagingSenderId: "TU_MESSAGING_SENDER_ID",
    appId: "TU_APP_ID"
};
```

### 5. Configurar GitHub Pages

1. Ve a tu repositorio en GitHub
2. Ve a **Settings** → **Pages**
3. En la sección "Build and deployment":
   - Source: **GitHub Actions**
4. El workflow ya está configurado automáticamente

## 📖 Cómo Usar

### Agregar un Libro

**Opción 1: Por ISBN**
1. Haz clic en "+ Agregar Libro"
2. Ingresa el ISBN (10 o 13 dígitos)
3. Haz clic en "Buscar"
4. Los datos se autocompletarán desde OpenLibrary
5. Completa los campos faltantes si es necesario
6. Haz clic en "Guardar Libro"

**Opción 2: Datos Manuales**
1. Haz clic en "+ Agregar Libro"
2. Completa todos los campos requeridos (*)
3. Selecciona el estado de lectura
4. Agrega calificación y notas (opcional)
5. Haz clic en "Guardar Libro"

### Buscar y Filtrar

- **Barra de búsqueda**: Busca por título o autor
- **Filtro por género**: Selecciona un género específico
- **Filtro por autor**: Selecciona un autor específico
- **Filtro por estado**: Filtra por "Por leer", "Leyendo" o "Leído"
- **Limpiar filtros**: Restaura la vista original

### Editar un Libro

1. Haz clic en la tarjeta del libro o en el botón "Editar"
2. Modifica los datos que desees
3. Haz clic en "Guardar Libro"

### Eliminar un Libro

1. Abre la tarjeta del libro
2. Haz clic en el botón "Eliminar"
3. Confirma la acción

### Ver Detalles del Libro

1. Haz clic en la tarjeta del libro para ver todos los detalles en una vista ampliada

## 📁 Estructura del Proyecto

```
MerceBiblio/
├── index.html              # Estructura HTML principal
├── css/
│   └── styles.css          # Estilos responsivos (CSS Grid + Flexbox)
├── js/
│   ├── app.js              # Inicialización principal
│   ├── firebase.js         # Configuración y funciones de Firestore
│   ├── openLibrary.js      # Integración con OpenLibrary API
│   └── ui.js               # Gestión de interfaz de usuario
├── .github/
│   └── workflows/
│       └── deploy.yml      # Workflow de GitHub Actions
└── README.md               # Este archivo
```

## 🔐 Seguridad

- **Nunca compartas** tu `apiKey` de Firebase en repositorios públicos
- Usa variables de entorno en producción
- Configura reglas de seguridad en Firestore apropiadamente
- Para un uso completamente privado, considera usar autenticación en Firebase

## 📱 Responsive Design

La aplicación está optimizada para:
- 📱 Dispositivos móviles (320px - 480px)
- 📱 Tablets (481px - 768px)
- 💻 Desktops (769px+)

## 🐛 Solución de Problemas

### "Error de conexión a Firebase"
- Verifica que la configuración en `js/firebase.js` sea correcta
- Asegúrate de que Firestore Database esté creado
- Revisa la consola del navegador (F12) para ver mensajes de error

### "No se encuentra el libro por ISBN"
- Verifica que el ISBN sea correcto (10 o 13 dígitos)
- OpenLibrary podría no tener el libro en su base de datos
- Intenta ingresando los datos manualmente

### "Los cambios no aparecen en GitHub Pages"
- Espera a que el workflow de GitHub Actions termine (5-10 minutos)
- Abre la página en una pestaña privada (incógnito) para evitar caché
- Verifica que el branch sea `main` o el configurado en Pages

## 📝 Licencia

Este proyecto es de uso personal y educativo.

## 🤝 Contribuciones

¡Las mejoras son bienvenidas! Puedes:
- Reportar bugs
- Sugerir nuevas características
- Hacer fork y crear pull requests

## 📞 Soporte

Si tienes problemas:
1. Revisa la sección de "Solución de Problemas"
2. Consulta la documentación de [Firebase](https://firebase.google.com/docs)
3. Revisa la [API de OpenLibrary](https://openlibrary.org/developers/api)

---

**¡Disfruta organizando tu biblioteca! 📚✨**