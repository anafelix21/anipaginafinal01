// =====================================
// PANEL ADMIN UNIFICADO - JavaScript
// =====================================

let categorias = [];
let productoEditando = null;

// =====================================
// INICIALIZACIÓN AL CARGAR LA PÁGINA
// =====================================
document.addEventListener('DOMContentLoaded', () => {
    initializarTabs();
    cargarCategorias();
    cargarProductos();
    cargarUsuarios();
    cargarCompras();
    cargarReclamos();
    configurarFormularioProducto();
});

// =====================================
// SISTEMA DE TABS
// =====================================
function initializarTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.getAttribute('data-tab');
            mostrarTab(tabName);
            
            // Actualizar estado activo del botón
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });
}

function mostrarTab(tabName) {
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(content => {
        content.classList.remove('active');
    });
    
    const activeTab = document.getElementById(tabName);
    if (activeTab) {
        activeTab.classList.add('active');
    }
}

// =====================================
// ALERTAS
// =====================================
function mostrarAlerta(mensaje, tipo = 'success') {
    const alertContainer = document.getElementById('alertContainer');
    const alert = document.createElement('div');
    alert.className = `alert alert-${tipo}`;
    alert.textContent = mensaje;

    alertContainer.innerHTML = '';
    alertContainer.appendChild(alert);

    setTimeout(() => alert.remove(), 3000);
}

// =====================================
// CARGAR CATEGORÍAS
// =====================================
async function cargarCategorias() {
    try {
        console.log('📦 Iniciando carga de categorías...');
        
        const response = await fetch('/api/categorias');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('📦 Respuesta del servidor:', data);
        
        categorias = data.categorias || [];
        console.log('📦 Categorías cargadas:', categorias.length, 'items');
        
        renderizarCategorias();
    } catch (error) {
        console.error('❌ Error al cargar categorías:', error);
        mostrarAlerta('⚠️ Error al cargar categorías: ' + error.message, 'danger');
    }
}

function renderizarCategorias() {
    const container = document.getElementById('categoriasContainer');
    if (!container) {
        console.error('❌ Contenedor categoriasContainer no encontrado en el DOM');
        return;
    }
    
    console.log('📦 Renderizando categorías en contenedor...');
    container.innerHTML = '';

    if (categorias.length === 0) {
        console.warn('⚠️ No hay categorías para renderizar');
        container.innerHTML = '<p style="color: #999;">No hay categorías disponibles</p>';
        return;
    }

    categorias.forEach(cat => {
        const label = document.createElement('label');
        label.className = 'checkbox-label';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = cat.id;
        checkbox.className = 'categoria-checkbox';

        label.appendChild(checkbox);
        label.appendChild(document.createTextNode(cat.nombre));
        container.appendChild(label);
    });
    
    console.log('✅ Categorías renderizadas exitosamente');
}

// =====================================
// FORMULARIO AGREGAR PRODUCTO
// =====================================
function configurarFormularioProducto() {
    const form = document.getElementById('productoForm');
    if (!form) return;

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

        console.log('📦 Enviando producto:', producto);

        try {
            const response = await fetch('/api/productos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(producto)
            });

            const data = await response.json();
            console.log('📦 Respuesta del servidor:', data);

            if (response.ok) {
                mostrarAlerta('✅ Producto agregado correctamente', 'success');
                form.reset();
                cargarProductos();
            } else {
                const errorMsg = data.error || 'Error desconocido al agregar producto';
                mostrarAlerta(`❌ ${errorMsg}`, 'danger');
                console.error('Error del servidor:', data);
            }
        } catch (error) {
            mostrarAlerta('❌ Error al guardar producto: ' + error.message, 'danger');
            console.error('Excepción:', error);
        }
    });
}

// =====================================
// CARGAR PRODUCTOS
// =====================================
async function cargarProductos() {
    try {
        console.log('📦 Iniciando carga de productos...');
        const response = await fetch('/api/productos');
        const data = await response.json();

        const tbody = document.getElementById('productosBody');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (!data.productos || data.productos.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">No hay productos registrados</td></tr>';
            return;
        }

        console.log(`✅ ${data.productos.length} productos cargados`);

        data.productos.forEach(p => {
            // Obtener nombres de categorías
            const categorias = p.categorias && p.categorias.length > 0 
                ? p.categorias.map(c => c.nombre).join(', ')
                : 'Sin categoría';
            
            const row = `
                <tr>
                    <td>${p.id}</td>
                    <td>${p.nombre}</td>
                    <td><small>${categorias}</small></td>
                    <td>₡${p.precio.toFixed(2)}</td>
                    <td>${p.stock}</td>
                    <td><img src="/static/image/${p.imagen}" class="img-preview" alt="${p.nombre}" onerror="this.src='/static/image/default.jpg'"></td>
                    <td>
                        <button class="btn" onclick="editarProducto(${p.id})" title="Editar">✏️</button>
                        <button class="btn btn-danger" onclick="eliminarProducto(${p.id})" title="Eliminar">🗑️</button>
                    </td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
    } catch (error) {
        mostrarAlerta('❌ Error al cargar productos', 'danger');
        console.error(error);
    }
}

// =====================================
// EDITAR PRODUCTO
// =====================================
async function editarProducto(id) {
    try {
        const response = await fetch(`/api/productos/${id}`);
        const p = await response.json();

        productoEditando = id;
        
        const modal = document.getElementById('productoModal');
        const form = document.getElementById('productoEditForm');

        document.getElementById('productoId').value = id;
        document.getElementById('editNombre').value = p.nombre;
        document.getElementById('editDescripcion').value = p.descripcion;
        document.getElementById('editPrecio').value = p.precio;
        document.getElementById('editStock').value = p.stock;
        document.getElementById('editImagen').value = p.imagen;

        // Cargar categorías del producto
        const response2 = await fetch(`/api/productos/${id}/categorias`);
        const data = await response2.json();
        const categoriasProducto = data.categorias_ids || [];

        // No hay checkboxes en el modal de edición, pero podrías agregar si quieres

        modal.style.display = 'block';

        // Manejar envío del formulario
        form.onsubmit = async (e) => {
            e.preventDefault();

            const productoActualizado = {
                nombre: document.getElementById('editNombre').value,
                descripcion: document.getElementById('editDescripcion').value,
                precio: parseFloat(document.getElementById('editPrecio').value),
                stock: parseInt(document.getElementById('editStock').value),
                imagen: document.getElementById('editImagen').value,
                categorias_ids: categoriasProducto
            };

            try {
                const resp = await fetch(`/api/productos/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(productoActualizado)
                });

                if (resp.ok) {
                    mostrarAlerta('✅ Producto actualizado correctamente', 'success');
                    cerrarModalProducto();
                    cargarProductos();
                } else {
                    mostrarAlerta('❌ Error al actualizar producto', 'danger');
                }
            } catch (error) {
                mostrarAlerta('❌ Error al actualizar producto', 'danger');
                console.error(error);
            }
        };
    } catch (error) {
        mostrarAlerta('❌ Error al cargar producto', 'danger');
        console.error(error);
    }
}

// =====================================
// ELIMINAR PRODUCTO
// =====================================
async function eliminarProducto(id) {
    if (confirm('¿Deseas eliminar este producto? Esta acción no se puede deshacer.')) {
        try {
            const response = await fetch(`/api/productos/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                mostrarAlerta('✅ Producto eliminado correctamente', 'success');
                cargarProductos();
            } else {
                mostrarAlerta('❌ Error al eliminar producto', 'danger');
            }
        } catch (error) {
            mostrarAlerta('❌ Error al eliminar producto', 'danger');
            console.error(error);
        }
    }
}

function cerrarModalProducto() {
    const modal = document.getElementById('productoModal');
    modal.style.display = 'none';
}

// =====================================
// CARGAR USUARIOS
// =====================================
async function cargarUsuarios() {
    try {
        console.log('👤 Iniciando carga de usuarios...');
        const response = await fetch('/api/usuarios');
        console.log('👤 Status:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        console.log('👤 Usuarios cargados:', data.usuarios?.length || 0);

        const tbody = document.getElementById('usuariosBody');
        if (!tbody) {
            console.error('❌ Element usuariosBody not found');
            return;
        }

        tbody.innerHTML = '';

        if (!data.usuarios || data.usuarios.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">No hay usuarios registrados</td></tr>';
            return;
        }

        data.usuarios.forEach(u => {
            const row = `
                <tr>
                    <td>${u.id}</td>
                    <td>${u.nombre}</td>
                    <td>${u.email}</td>
                    <td>${u.telefono || 'N/A'}</td>
                    <td>${u.provincia || 'N/A'}</td>
                    <td>✅ Activo</td>
                    <td>
                        <button class="btn btn-info" onclick="verDetallesUsuario(${u.id})" title="Ver">👁️</button>
                    </td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
        console.log('✅ Usuarios renderizados exitosamente');
    } catch (error) {
        console.error('❌ Error al cargar usuarios:', error);
        const tbody = document.getElementById('usuariosBody');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: red;">Error: ' + error.message + '</td></tr>';
        }
    }
}

function verDetallesUsuario(id) {
    alert(`Detalles del usuario ${id}. Función en desarrollo.`);
}

// =====================================
// CARGAR COMPRAS/PEDIDOS
// =====================================
async function cargarCompras() {
    try {
        console.log('🛒 Iniciando carga de compras...');
        const response = await fetch('/api/pedidos');
        console.log('🛒 Status:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        console.log('🛒 Compras cargadas:', data.pedidos?.length || 0);

        const tbody = document.getElementById('comprasBody');
        if (!tbody) {
            console.error('❌ Element comprasBody not found');
            return;
        }

        tbody.innerHTML = '';

        if (!data.pedidos || data.pedidos.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No hay compras registradas</td></tr>';
            return;
        }

        data.pedidos.forEach(p => {
            const fecha = new Date(p.fecha).toLocaleDateString('es-ES');
            const estado = p.estado || 'Pendiente';
            
            const row = `
                <tr>
                    <td>${p.id}</td>
                    <td>${p.usuario_nombre || 'Usuario ' + p.usuario_id}</td>
                    <td>₡${p.total.toFixed(2)}</td>
                    <td>${estado}</td>
                    <td>${fecha}</td>
                    <td>
                        <button class="btn btn-info" onclick="verDetallesCompra(${p.id})" title="Ver">👁️</button>
                    </td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
        console.log('✅ Compras renderizadas exitosamente');
    } catch (error) {
        console.error('❌ Error al cargar compras:', error);
        const tbody = document.getElementById('comprasBody');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: red;">Error: ' + error.message + '</td></tr>';
        }
    }
}

function verDetallesCompra(id) {
    const modal = document.getElementById('compraModal');
    modal.style.display = 'block';

    fetch(`/api/pedidos/${id}`)
        .then(res => res.json())
        .then(p => {
            const details = document.getElementById('compraDetails');
            const fecha = new Date(p.fecha).toLocaleDateString('es-ES');
            
            details.innerHTML = `
                <p><strong>ID Pedido:</strong> ${p.id}</p>
                <p><strong>Usuario:</strong> ${p.usuario_nombre || 'Usuario ' + p.usuario_id}</p>
                <p><strong>Total:</strong> ₡${p.total.toFixed(2)}</p>
                <p><strong>Estado:</strong> ${p.estado || 'Pendiente'}</p>
                <p><strong>Fecha:</strong> ${fecha}</p>
                <h4>Artículos:</h4>
                <ul id="itemsList"></ul>
            `;

            // Cargar items del pedido
            fetch(`/api/pedidos/${id}/items`)
                .then(res => res.json())
                .then(data => {
                    const itemsList = document.getElementById('itemsList');
                    if (data.items && data.items.length > 0) {
                        data.items.forEach(item => {
                            const li = document.createElement('li');
                            li.textContent = `${item.producto_nombre} - Cantidad: ${item.cantidad} - Precio: ₡${item.precio_unitario.toFixed(2)}`;
                            itemsList.appendChild(li);
                        });
                    }
                })
                .catch(err => console.error('Error al cargar items:', err));
        })
        .catch(err => console.error('Error al cargar compra:', err));
}

function cerrarModalCompra() {
    const modal = document.getElementById('compraModal');
    modal.style.display = 'none';
}

// =====================================
// CARGAR RECLAMOS
// =====================================
async function cargarReclamos() {
    try {
        console.log('📋 Iniciando carga de reclamos...');
        const response = await fetch('/api/reclamos');
        console.log('📋 Status:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        console.log('📋 Reclamos cargados:', data.reclamos?.length || 0);

        const tbody = document.getElementById('reclamosBody');
        if (!tbody) {
            console.error('❌ Element reclamosBody not found');
            return;
        }

        tbody.innerHTML = '';

        if (!data.reclamos || data.reclamos.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">No hay reclamos registrados</td></tr>';
            return;
        }

        data.reclamos.forEach(r => {
            const fecha = new Date(r.fecha).toLocaleDateString('es-ES');
            
            const row = `
                <tr>
                    <td>${r.id}</td>
                    <td>${r.usuario_nombre || 'Usuario ' + r.usuario_id}</td>
                    <td>${r.tipo || 'General'}</td>
                    <td>${r.descripcion.substring(0, 50)}...</td>
                    <td>${r.estado || 'Abierto'}</td>
                    <td>${fecha}</td>
                    <td>
                        <button class="btn btn-danger" onclick="eliminarReclamo(${r.id})" title="Eliminar">🗑️</button>
                    </td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
        console.log('✅ Reclamos renderizados exitosamente');
    } catch (error) {
        console.error('❌ Error al cargar reclamos:', error);
        const tbody = document.getElementById('reclamosBody');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: red;">Error: ' + error.message + '</td></tr>';
        }
    }
}

function eliminarReclamo(id) {
    if (confirm('¿Deseas eliminar este reclamo?')) {
        fetch(`/api/reclamos/${id}`, {
            method: 'DELETE'
        })
            .then(res => {
                if (res.ok) {
                    mostrarAlerta('✅ Reclamo eliminado correctamente', 'success');
                    cargarReclamos();
                } else {
                    mostrarAlerta('❌ Error al eliminar reclamo', 'danger');
                }
            })
            .catch(err => {
                mostrarAlerta('❌ Error al eliminar reclamo', 'danger');
                console.error(err);
            });
    }
}

// =====================================
// CERRAR MODALES
// =====================================
window.onclick = (event) => {
    const productoModal = document.getElementById('productoModal');
    const compraModal = document.getElementById('compraModal');

    if (event.target === productoModal) {
        cerrarModalProducto();
    }
    if (event.target === compraModal) {
        cerrarModalCompra();
    }
};