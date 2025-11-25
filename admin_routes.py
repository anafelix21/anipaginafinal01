"""
NUEVAS RUTAS PARA EL PANEL ADMIN - Agregar al final de app.py
Panel administrativo completo: Usuarios, Productos, Carrito, Reclamos
"""

# ============================================================================
# 🔐 DECORADOR PARA ADMIN
# ============================================================================


def admin_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if "is_admin" not in session or not session["is_admin"]:
            return redirect(url_for("login"))
        return f(*args, **kwargs)

    return decorated_function


# ============================================================================
# 📊 PANEL ADMIN - Dashboard Principal
# ============================================================================


@app.route("/admin/dashboard")
@admin_required
def admin_dashboard():
    """Panel principal del admin"""
    cur = mysql.connection.cursor()

    # Estadísticas
    cur.execute("SELECT COUNT(*) FROM usuarios")
    total_usuarios = cur.fetchone()[0]

    cur.execute("SELECT COUNT(*) FROM productos")
    total_productos = cur.fetchone()[0]

    cur.execute("SELECT COUNT(*) FROM pedidos")
    total_pedidos = cur.fetchone()[0]

    cur.execute("SELECT COUNT(*) FROM reclamos")
    total_reclamos = cur.fetchone()[0]

    cur.close()

    return render_template(
        "admin_dashboard.html",
        admin_name=session.get("admin_name"),
        total_usuarios=total_usuarios,
        total_productos=total_productos,
        total_pedidos=total_pedidos,
        total_reclamos=total_reclamos,
    )


@app.route("/admin/logout")
def admin_logout():
    """Cerrar sesión del admin"""
    session.clear()
    return redirect(url_for("login"))


# ============================================================================
# 👤 GESTIÓN DE USUARIOS
# ============================================================================


@app.route("/admin/usuarios")
@admin_required
def admin_usuarios():
    """Vista de gestión de usuarios"""
    cur = mysql.connection.cursor()
    cur.execute("SELECT * FROM usuarios ORDER BY fecha_creacion DESC")
    usuarios = cur.fetchall()
    cur.close()
    return render_template("admin_usuarios.html", usuarios=usuarios)


@app.route("/api/usuarios", methods=["GET"])
@admin_required
def api_usuarios():
    """API para obtener usuarios"""
    cur = mysql.connection.cursor()
    cur.execute("SELECT id, nombre, apellido, email, dni, direccion FROM usuarios")
    usuarios = cur.fetchall()
    cur.close()

    resultado = []
    for u in usuarios:
        resultado.append(
            {
                "id": u[0],
                "nombre": u[1],
                "apellido": u[2],
                "email": u[3],
                "dni": u[4],
                "direccion": u[5],
            }
        )

    return {"usuarios": resultado}


@app.route("/api/usuarios/<int:usuario_id>", methods=["GET", "PUT", "DELETE"])
@admin_required
def api_usuario(usuario_id):
    """API para obtener, editar o eliminar un usuario"""
    cur = mysql.connection.cursor()

    if request.method == "GET":
        cur.execute("SELECT * FROM usuarios WHERE id=%s", (usuario_id,))
        u = cur.fetchone()
        cur.close()

        if u:
            return {
                "id": u[0],
                "nombre": u[1],
                "apellido": u[2],
                "email": u[3],
                "dni": u[5],
                "direccion": u[6],
                "fecha_nacimiento": str(u[7]) if u[7] else None,
            }
        return {"error": "Usuario no encontrado"}, 404

    elif request.method == "PUT":
        data = request.json
        cur.execute(
            """
            UPDATE usuarios SET nombre=%s, apellido=%s, email=%s, dni=%s, direccion=%s
            WHERE id=%s
        """,
            (
                data["nombre"],
                data["apellido"],
                data["email"],
                data["dni"],
                data["direccion"],
                usuario_id,
            ),
        )
        mysql.connection.commit()
        cur.close()
        return {"success": True}

    elif request.method == "DELETE":
        cur.execute("DELETE FROM usuarios WHERE id=%s", (usuario_id,))
        mysql.connection.commit()
        cur.close()
        return {"success": True}


# ============================================================================
# 🏪 GESTIÓN DE PRODUCTOS
# ============================================================================


@app.route("/admin/productos")
@admin_required
def admin_productos():
    """Vista de gestión de productos"""
    cur = mysql.connection.cursor()
    cur.execute(
        """
        SELECT id, nombre, descripcion, precio, stock, imagen, activo
        FROM productos ORDER BY id DESC
    """
    )
    productos = cur.fetchall()
    cur.close()
    return render_template("admin_productos.html", productos=productos)


@app.route("/api/productos", methods=["GET", "POST"])
def api_productos():
    """API para obtener todos los productos o crear nuevo"""
    cur = mysql.connection.cursor()

    if request.method == "GET":
        cur.execute(
            """
            SELECT id, nombre, descripcion, precio, stock, imagen, activo
            FROM productos WHERE activo=1 ORDER BY id DESC
        """
        )
        productos = cur.fetchall()
        cur.close()

        resultado = []
        for p in productos:
            resultado.append(
                {
                    "id": p[0],
                    "nombre": p[1],
                    "descripcion": p[2],
                    "precio": float(p[3]),
                    "stock": p[4],
                    "imagen": p[5],
                    "activo": p[6],
                }
            )

        return {"productos": resultado}

    elif request.method == "POST":
        if not session.get("is_admin"):
            return {"error": "No autorizado"}, 401

        data = request.json
        cur.execute(
            """
            INSERT INTO productos (nombre, descripcion, precio, stock, imagen, activo)
            VALUES (%s, %s, %s, %s, %s, 1)
        """,
            (
                data["nombre"],
                data["descripcion"],
                data["precio"],
                data["stock"],
                data["imagen"],
            ),
        )
        mysql.connection.commit()

        producto_id = cur.lastrowid
        cur.close()

        return {"success": True, "id": producto_id}, 201


@app.route("/api/productos/<int:producto_id>", methods=["GET", "PUT", "DELETE"])
@admin_required
def api_producto(producto_id):
    """API para obtener, editar o eliminar un producto"""
    cur = mysql.connection.cursor()

    if request.method == "GET":
        cur.execute(
            """
            SELECT id, nombre, descripcion, precio, stock, imagen, activo
            FROM productos WHERE id=%s
        """,
            (producto_id,),
        )
        p = cur.fetchone()
        cur.close()

        if p:
            return {
                "id": p[0],
                "nombre": p[1],
                "descripcion": p[2],
                "precio": float(p[3]),
                "stock": p[4],
                "imagen": p[5],
                "activo": p[6],
            }
        return {"error": "Producto no encontrado"}, 404

    elif request.method == "PUT":
        data = request.json
        cur.execute(
            """
            UPDATE productos SET nombre=%s, descripcion=%s, precio=%s, stock=%s, imagen=%s
            WHERE id=%s
        """,
            (
                data["nombre"],
                data["descripcion"],
                data["precio"],
                data["stock"],
                data["imagen"],
                producto_id,
            ),
        )
        mysql.connection.commit()
        cur.close()
        return {"success": True}

    elif request.method == "DELETE":
        # Soft delete (marcar como inactivo)
        cur.execute("UPDATE productos SET activo=0 WHERE id=%s", (producto_id,))
        mysql.connection.commit()
        cur.close()
        return {"success": True}


# ============================================================================
# 🛒 GESTIÓN DE CARRITO / PEDIDOS
# ============================================================================


@app.route("/admin/carrito")
@admin_required
def admin_carrito():
    """Vista de gestión de carrito/pedidos"""
    cur = mysql.connection.cursor()
    cur.execute(
        """
        SELECT p.id, u.nombre, u.apellido, p.total, p.estado, p.fecha
        FROM pedidos p
        INNER JOIN usuarios u ON p.usuario_id = u.id
        ORDER BY p.fecha DESC
    """
    )
    pedidos = cur.fetchall()
    cur.close()
    return render_template("admin_carrito.html", pedidos=pedidos)


@app.route("/api/pedidos", methods=["GET"])
@admin_required
def api_pedidos():
    """API para obtener todos los pedidos"""
    cur = mysql.connection.cursor()
    cur.execute(
        """
        SELECT p.id, u.nombre, u.apellido, p.total, p.estado, p.fecha
        FROM pedidos p
        INNER JOIN usuarios u ON p.usuario_id = u.id
        ORDER BY p.fecha DESC
    """
    )
    pedidos = cur.fetchall()
    cur.close()

    resultado = []
    for p in pedidos:
        resultado.append(
            {
                "id": p[0],
                "cliente": f"{p[1]} {p[2]}",
                "total": float(p[3]),
                "estado": p[4],
                "fecha": str(p[5]),
            }
        )

    return {"pedidos": resultado}


# ============================================================================
# 📘 GESTIÓN DE RECLAMOS
# ============================================================================


@app.route("/admin/reclamos")
@admin_required
def admin_reclamos():
    """Vista de gestión de reclamos"""
    cur = mysql.connection.cursor()
    cur.execute(
        """
        SELECT r.id, u.nombre, u.apellido, r.tipo, r.mensaje, r.fecha
        FROM reclamos r
        INNER JOIN usuarios u ON r.usuario_id = u.id
        ORDER BY r.fecha DESC
    """
    )
    reclamos = cur.fetchall()
    cur.close()
    return render_template("admin_reclamos.html", reclamos=reclamos)


@app.route("/api/reclamos", methods=["GET"])
@admin_required
def api_reclamos():
    """API para obtener todos los reclamos"""
    cur = mysql.connection.cursor()
    cur.execute(
        """
        SELECT r.id, u.nombre, u.apellido, r.tipo, r.mensaje, r.fecha
        FROM reclamos r
        INNER JOIN usuarios u ON r.usuario_id = u.id
        ORDER BY r.fecha DESC
    """
    )
    reclamos = cur.fetchall()
    cur.close()

    resultado = []
    for r in reclamos:
        resultado.append(
            {
                "id": r[0],
                "usuario": f"{r[1]} {r[2]}",
                "tipo": r[3],
                "mensaje": r[4],
                "fecha": str(r[5]),
            }
        )

    return {"reclamos": resultado}


@app.route("/api/reclamos/<int:reclamo_id>", methods=["DELETE"])
@admin_required
def api_reclamo_delete(reclamo_id):
    """Eliminar un reclamo"""
    cur = mysql.connection.cursor()
    cur.execute("DELETE FROM reclamos WHERE id=%s", (reclamo_id,))
    mysql.connection.commit()
    cur.close()
    return {"success": True}


# ============================================================================
# 🛍️ PÁGINA DE TIENDA - Productos visibles para clientes
# ============================================================================


@app.route("/productos")
def productos():
    """Mostrar todos los productos de la tienda"""
    cur = mysql.connection.cursor()
    cur.execute(
        """
        SELECT id, nombre, descripcion, precio, stock, imagen
        FROM productos WHERE activo=1 AND stock>0
        ORDER BY id DESC
    """
    )
    productos = cur.fetchall()
    cur.close()

    resultado = []
    for p in productos:
        resultado.append(
            {
                "id": p[0],
                "nombre": p[1],
                "descripcion": p[2],
                "precio": float(p[3]),
                "stock": p[4],
                "imagen": p[5],
            }
        )

    return render_template("productos.html", productos=resultado)


# ============================================================================
# 🛒 CARRITO DE COMPRAS - Cliente
# ============================================================================


@app.route("/carrito")
@login_required
def carrito():
    """Página del carrito del cliente"""
    return render_template("carrito.html", user_id=session.get("user_id"))


@app.route("/api/carrito", methods=["POST"])
@login_required
def api_agregar_carrito():
    """Agregar producto al carrito"""
    data = request.json
    usuario_id = session.get("user_id")

    cur = mysql.connection.cursor()

    # Crear o actualizar carrito
    cur.execute(
        """
        SELECT id FROM pedidos WHERE usuario_id=%s AND estado='pendiente'
        LIMIT 1
    """,
        (usuario_id,),
    )

    pedido = cur.fetchone()

    if not pedido:
        # Crear nuevo pedido
        cur.execute(
            """
            INSERT INTO pedidos (usuario_id, subtotal, igv, envio, total, estado)
            VALUES (%s, 0, 0, 0, 0, 'pendiente')
        """,
            (usuario_id,),
        )
        mysql.connection.commit()
        pedido_id = cur.lastrowid
    else:
        pedido_id = pedido[0]

    # Agregar item al pedido
    precio = data["precio"]
    cantidad = data["cantidad"]
    subtotal = precio * cantidad

    cur.execute(
        """
        INSERT INTO pedido_items (pedido_id, producto_id, nombre, precio, cantidad, subtotal)
        VALUES (%s, %s, %s, %s, %s, %s)
    """,
        (pedido_id, data["producto_id"], data["nombre"], precio, cantidad, subtotal),
    )

    mysql.connection.commit()
    cur.close()

    return {"success": True, "pedido_id": pedido_id}


if __name__ == "__main__":
    app.run(debug=True, port=5000)
