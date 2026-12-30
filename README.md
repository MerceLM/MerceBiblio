# 📚 MerceBiblio

Biblioteca personal, construida con HTML, CSS, JavaScript vanilla y Firebase.

## ✨ Características

- **Agregar/Editar/Eliminar libros**
- **Búsqueda por ISBN** - Consulta OpenLibrary y Google Books para autocompletar datos y sinopsis
- **Recuperación de portadas** - Si falta o falla la imagen guardada, se busca por ISBN en Casa del Libro, OpenLibrary y Google Books
- **Filtrado** - Por colección/serie, autor y estado de lectura
- **Buscar libros** - Por título y autor en tiempo real
- **Volver al inicio** - Botón disponible al desplazarse por el listado
- **Calificaciones** - Calificación de los libros leídos (1-5 estrellas)
- **Fecha de lectura** - Aparece junto al estado en las tarjetas de los libros leídos
- **Notas personales** - Guardar impresiones y reflexiones
- **Sincronización en la nube** - Almacenamiento en Firebase Firestore
- **Responsive Design** - Funciona en móvil, tablet y desktop
- **Despliegue automático** - GitHub Actions deploy a GitHub Pages

## 🛠️ Tecnologías Utilizadas

- **Frontend**: HTML5, CSS3 (Grid + Flexbox), JavaScript ES6+
- **Base de datos**: Firebase Firestore
- **APIs externas**: OpenLibrary y Google Books (búsqueda por ISBN)
- **Hosting**: GitHub Pages
- **CI/CD**: GitHub Actions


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

## 📖 Cómo Usar

### Agregar un Libro

**Opción 1: Por ISBN**
1. Haz clic en "+ Agregar Libro"
2. Ingresa el ISBN (10 o 13 dígitos)
3. Haz clic en "Buscar"
4. Los datos disponibles se autocompletarán desde OpenLibrary y Google Books. Si falta la sinopsis, también se buscan obras con el mismo título y autor en ambas fuentes.
5. Completa los campos faltantes si es necesario
6. Haz clic en "Guardar Libro"

Si una portada no está disponible, se intenta recuperar automáticamente usando el ISBN guardado, sin cambiar la URL original. Se busca la edición de ese ISBN; no se seleccionan automáticamente otras ediciones en tapa blanda o dura. Si ninguna fuente ofrece imagen, se muestra un marcador.

**Opción 2: Datos Manuales**
1. Haz clic en "+ Agregar Libro"
2. Completa todos los campos requeridos (*)
3. Selecciona el estado de lectura
4. Agrega calificación y notas (opcional)
5. Haz clic en "Guardar Libro"

### Buscar y Filtrar

- **Barra de búsqueda**: Busca por título o autor
- **Filtro por colección/serie**: Selecciona una colección o saga concreta
- **Filtro por autor**: Selecciona un autor específico
- **Filtro por estado**: Filtra por "Por leer", "Leyendo" o "Leído"
- **Filtro por año de lectura**: Muestra los libros leídos en el año elegido, ordenados por fecha de lectura de la más antigua a la más reciente; debajo de las estadísticas aparece el total por año para toda la biblioteca. Haz clic en un año para filtrarlo o vuelve a pulsarlo para quitar el filtro.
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

1. Si el libro tiene sinopsis, en la tarjeta aparece el enlace "Leer mas" dentro de los campos del libro.
2. Haz clic en "Leer mas" para abrir el modal con la sinopsis completa.

## 📁 Estructura del Proyecto

```
/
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

## 📱 Responsive Design

La aplicación está optimizada para:
- Dispositivos móviles (320px - 480px)
- Tablets (481px - 768px)
- Desktops (769px+)

## 🐛 Solución de Problemas

### "Error de conexión a Firebase"
- Verifica que la configuración en `js/firebase.js` sea correcta
- Asegúrate de que Firestore Database esté creado
- Revisa la consola del navegador (F12) para ver mensajes de error

### "No se encuentra el libro por ISBN"
- Verifica que el ISBN sea correcto (10 o 13 dígitos)
- El libro podría no estar en OpenLibrary ni en Google Books, o alguna fuente podría estar temporalmente indisponible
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
