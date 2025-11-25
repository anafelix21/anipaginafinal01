// 🗑️ Eliminar reclamo con confirmación
document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".delete-btn").forEach(btn => {
        btn.addEventListener("click", async () => {
            const id = btn.dataset.id;

            if (confirm("¿Deseas eliminar este reclamo?")) {
                try {
                    const response = await fetch(`/api/reclamos/${id}`, {
                        method: "DELETE"
                    });

                    if (response.ok) {
                        alert("Reclamo eliminado correctamente");
                        location.reload();
                    } else {
                        alert("Error al eliminar reclamo");
                    }
                } catch (error) {
                    alert("No se pudo conectar con el servidor");
                }
            }
        });
    });
});