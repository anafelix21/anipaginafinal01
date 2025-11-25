let productoEditando = null;
let categorias = [];
const modal = document.getElementById('productoModal');
const form = document.getElementById('productoForm');

// Cargar productos y categorías al iniciar
window.addEventListener('load', () => {
    cargarCategorias();
    cargarProductos();
});

// ==========================
// CARGAR CATEGORÍAS
// ==========================
async function cargarCategorias() {
    try {
        const response = await fetch('/api/categorias/publicas');
        const data = await response.json();
        categorias = data.categorias || [];
        console.log("Categorias cargadas:", categorias);
        renderizarCategorias();
    } catch (error) {
        console.error('Error al cargar categorías:', error);
    }
}

function renderizarCategorias() {
    const container = document.getElementById('categoriasContainer');
    container.innerHTML = '';

    console.log("Renderizando categorías:", categorias);

    categorias.forEach(cat => {
        const label = document.createElement('label');

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = cat.id;
        checkbox.className = 'categoria-checkbox';

        label.appendChild(checkbox);
        label.appendChild(document.createTextNode(cat.nombre));
        container.appendChild(label);
    });

    console.log("Checkboxes creados:", document.querySelectorAll('.categoria-checkbox').length);
}

// ==========================
// CARGAR PRODUCTOS
// ==========================
async function cargarProductos() {
    try {
        const response = await fetch('/api/productos');
        const data = await response.json();

        const tbody = document.getElementById('productosBody');
        tbody.innerHTML = '';

        data.productos.forEach(p => {
            const row = `
                <tr>
                    <td>${p.id}</td>
                    <td>${p.nombre}</td>
                    <td>S/. ${p.precio.toFixed(2)}</td>
                    <td>${p.stock}</td>
                    <td><img src="/static/image/${p.imagen}" class="img-preview" alt="${p.nombre}"></td>
                    <td>${p.activo ? '✅ Activo' : '❌ Inactivo'}</td>
                    <td>
                        <button class="btn" onclick="editarProducto(${p.id})">✏️</button>
                        <button class="btn btn-danger" onclick="eliminarProducto(${p.id})">🗑️</button>
                    </td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
    } catch (error) {
        mostrarAlerta('Error al cargar productos', 'danger');
        console.error(error);
    }
}

// ==========================
// MODAL AGREGAR
// ==========================
function abrirModalAgregar() {
    productoEditando = null;
    document.getElementById('modalTitle').textContent = 'Agregar Producto';
    form.reset();

    document.querySelectorAll('.categoria-checkbox').forEach(cb => cb.checked = false);
    modal.style.display = 'block';
}

// ==========================
// EDITAR PRODUCTO
// ==========================
async function editarProducto(id) {
    try {
        const response = await fetch(`/api/productos/${id}`);
        const p = await response.json();

        productoEditando = id;
        document.getElementById('modalTitle').textContent = 'Editar Producto';
        document.getElementById('nombre').value = p.nombre;
        document.getElementById('descripcion').value = p.descripcion;
        document.getElementById('precio').value = p.precio;
        document.getElementById('stock').value = p.stock;
        document.getElementById('imagen').value = p.imagen;

        const response2 = await fetch(`/api/productos/${id}/categorias`);
        const data = await response2.json();
        const categoriasProducto = data.categorias_ids || [];

        document.querySelectorAll('.categoria-checkbox').forEach(cb => {
            cb.checked = categoriasProducto.includes(parseInt(cb.value));
        });

        modal.style.display = 'block';
    } catch (error) {
        mostrarAlerta('Error al cargar producto', 'danger');
    }
}

// ==========================
// CERRAR MODAL
// ==========================
function cerrarModal() {
    modal.style.display = 'none';
}

window.onclick = (event) => {
    if (event.target === modal) {
        cerrarModal();
    }
};

// ==========================
// GUARDAR PRODUCTO
// ==========================
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const categoriasSeleccionadas = Array.from(
        document.querySelectorAll('.categoria-checkbox:checked')
    ).map(cb => parseInt(cb.value));

    const producto = {
        nombre: document.getElementById('nombre').value,
        descripcion: document.getElementById('descripcion').value,
        precio: parseFloat(document.getElementById('precio').value),
        stock: parseInt(document.getElementById('stock').value),
        imagen: document.getElementById('imagen').value,
        categorias_ids: categoriasSeleccionadas
    };

    // DEBUG
    console.log("Categorías seleccionadas:", categoriasSeleccionadas);
    console.log("Producto a guardar:", producto);

    try {
        let response;

        if (productoEditando) {
            response = await fetch(`/api/productos/${productoEditando}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(producto)
            });
            mostrarAlerta('Producto actualizado correctamente', 'success');
        } else {
            response = await fetch('/api/productos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(producto)
            });
            mostrarAlerta('Producto agregado correctamente', 'success');
        }

        if (response.ok) {
            cerrarModal();
            cargarProductos();
        }
    } catch (error) {
        mostrarAlerta('Error al guardar producto', 'danger');
        console.error(error);
    }
});

// ==========================
// ELIMINAR PRODUCTO
// ==========================
async function eliminarProducto(id) {
    if (confirm('¿Deseas eliminar este producto?')) {
        try {
            const response = await fetch(`/api/productos/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                mostrarAlerta('Producto eliminado correctamente', 'success');
                cargarProductos();
            }
        } catch (error) {
            mostrarAlerta('Error al eliminar producto', 'danger');
        }
    }
}

// ==========================
// ALERTAS
// ==========================
function mostrarAlerta(mensaje, tipo) {
    const alertContainer = document.getElementById('alertContainer');
    const alert = document.createElement('div');
    alert.className = `alert alert-${tipo}`;
    alert.textContent = mensaje;

    alertContainer.innerHTML = '';
    alertContainer.appendChild(alert);

    setTimeout(() => alert.remove(), 3000);
}